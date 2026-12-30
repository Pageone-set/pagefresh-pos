import JSZip from 'jszip';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';
import { exportDatabaseSnapshot, restoreDatabaseSnapshot } from '../db/database';
import { GDriveBackupFile } from '../types/models';

const DRIVE_API = 'https://www.googleapis.com/drive/v3';
const DRIVE_UPLOAD_API = 'https://www.googleapis.com/upload/drive/v3';
const BACKUP_FOLDER_NAME = 'PageFresh Backups';

function extFromUri(uri: string): string {
  const m = uri.toLowerCase().match(/\.(png|jpg|jpeg|webp)$/);
  return m ? m[1] : 'jpg';
}

export async function createBackupZipFile(): Promise<{ uri: string; sizeBytes: number; fileName: string }> {
  const zip = new JSZip();
  const snapshot = await exportDatabaseSnapshot();
  const photosFolder = zip.folder('photos');

  const products = snapshot.tables.products as Array<{ id: number; photo_uri: string | null }>;
  if (Array.isArray(products) && photosFolder) {
    for (const p of products) {
      if (p.photo_uri) {
        try {
          const info = await FileSystem.getInfoAsync(p.photo_uri);
          if (info.exists) {
            const b64 = await FileSystem.readAsStringAsync(p.photo_uri, {
              encoding: FileSystem.EncodingType.Base64,
            });
            const filename = `product_${p.id}.${extFromUri(p.photo_uri)}`;
            photosFolder.file(filename, b64, { base64: true });
            p.photo_uri = `ZIP:${filename}`;
          }
        } catch {
          // Skip unreadable photo while keeping database backup intact
        }
      }
    }
  }

  zip.file('database.json', JSON.stringify(snapshot));

  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  const fileName = `pagefresh-backup-${stamp}.zip`;
  const uri = `${FileSystem.cacheDirectory}${fileName}`;
  const b64Zip = await zip.generateAsync({ type: 'base64', compression: 'DEFLATE' });
  await FileSystem.writeAsStringAsync(uri, b64Zip, { encoding: FileSystem.EncodingType.Base64 });

  const info = await FileSystem.getInfoAsync(uri);
  const sizeBytes = info.exists && 'size' in info ? Number(info.size ?? 0) : 0;
  return { uri, sizeBytes, fileName };
}

export async function restoreFromZipUri(zipUri: string): Promise<void> {
  const b64 = await FileSystem.readAsStringAsync(zipUri, { encoding: FileSystem.EncodingType.Base64 });
  const zip = await JSZip.loadAsync(b64, { base64: true });
  const dbEntry = zip.file('database.json');
  if (!dbEntry) {
    throw new Error('Arsip backup tidak berisi file database.json.');
  }
  const snapshot = JSON.parse(await dbEntry.async('text'));

  const targetPhotoDir = `${FileSystem.documentDirectory}pagefresh-photos/`;
  await FileSystem.makeDirectoryAsync(targetPhotoDir, { intermediates: true });

  const products = snapshot?.tables?.products;
  if (Array.isArray(products)) {
    for (const p of products) {
      if (typeof p.photo_uri === 'string' && p.photo_uri.startsWith('ZIP:')) {
        const fname = p.photo_uri.slice(4);
        const entry = zip.file(`photos/${fname}`);
        if (entry) {
          const outUri = `${targetPhotoDir}${fname}`;
          const photoB64 = await entry.async('base64');
          await FileSystem.writeAsStringAsync(outUri, photoB64, { encoding: FileSystem.EncodingType.Base64 });
          p.photo_uri = outUri;
        } else {
          p.photo_uri = null;
        }
      }
    }
  }

  await restoreDatabaseSnapshot(snapshot);
}

export async function exportLocalBackup(): Promise<number> {
  const { uri, sizeBytes } = await createBackupZipFile();
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/zip',
      dialogTitle: 'Simpan Backup PageFresh (.zip)',
    });
  }
  return sizeBytes;
}

export async function importLocalBackup(): Promise<boolean> {
  const res = await DocumentPicker.getDocumentAsync({
    type: ['application/zip', 'application/octet-stream'],
    copyToCacheDirectory: true,
  });
  if (res.canceled || !res.assets?.[0]?.uri) return false;
  await restoreFromZipUri(res.assets[0].uri);
  return true;
}

// ── Google Drive REST API ────────────────────────────────────────────────
async function ensureBackupFolder(accessToken: string): Promise<string> {
  const q = encodeURIComponent(
    `name = '${BACKUP_FOLDER_NAME}' and mimeType = 'application/vnd.google-apps.folder' and trashed = false`
  );
  const searchRes = await fetch(`${DRIVE_API}/files?q=${q}&fields=files(id,name)`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!searchRes.ok) throw new Error('Gagal mengakses folder Google Drive.');
  const searchJson = (await searchRes.json()) as { files?: Array<{ id: string }> };
  if (searchJson.files && searchJson.files.length > 0) {
    return searchJson.files[0].id;
  }

  const createRes = await fetch(`${DRIVE_API}/files`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: BACKUP_FOLDER_NAME,
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  if (!createRes.ok) throw new Error('Gagal membuat folder backup di Google Drive.');
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function uploadBackupToGDrive(accessToken: string): Promise<{ fileName: string; sizeBytes: number }> {
  const { uri, sizeBytes, fileName } = await createBackupZipFile();
  const folderId = await ensureBackupFolder(accessToken);

  const metaRes = await fetch(`${DRIVE_UPLOAD_API}/files?uploadType=resumable`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Type': 'application/zip',
    },
    body: JSON.stringify({
      name: fileName,
      parents: [folderId],
    }),
  });
  if (!metaRes.ok) throw new Error('Gagal memulai unggah backup ke Google Drive.');
  const uploadUrl = metaRes.headers.get('location');
  if (!uploadUrl) throw new Error('URL unggah Google Drive tidak tersedia.');

  const uploadResult = await FileSystem.uploadAsync(uploadUrl, uri, {
    httpMethod: 'PUT',
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers: { 'Content-Type': 'application/zip' },
  });
  if (uploadResult.status < 200 || uploadResult.status >= 300) {
    throw new Error('Gagal mengunggah file backup ke Google Drive.');
  }
  return { fileName, sizeBytes };
}

export async function listGDriveBackups(accessToken: string): Promise<GDriveBackupFile[]> {
  const folderId = await ensureBackupFolder(accessToken);
  const q = encodeURIComponent(`'${folderId}' in parents and trashed = false`);
  const res = await fetch(
    `${DRIVE_API}/files?q=${q}&orderBy=modifiedTime desc&fields=files(id,name,modifiedTime,size)`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!res.ok) throw new Error('Gagal memuat daftar backup dari Google Drive.');
  const json = (await res.json()) as { files?: Array<any> };
  return (json.files ?? []).map((f) => ({
    id: String(f.id),
    name: String(f.name),
    modifiedTime: String(f.modifiedTime ?? ''),
    size: Number(f.size ?? 0),
  }));
}

export async function restoreBackupFromGDrive(accessToken: string, fileId: string): Promise<void> {
  const destUri = `${FileSystem.cacheDirectory}restore-${Date.now()}.zip`;
  const dl = await FileSystem.downloadAsync(`${DRIVE_API}/files/${fileId}?alt=media`, destUri, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (dl.status < 200 || dl.status >= 300) {
    throw new Error('Gagal mengunduh file backup dari Google Drive.');
  }
  await restoreFromZipUri(dl.uri);
}
