import * as AuthSession from 'expo-auth-session';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';
import { rp } from '../angka';
import { addCashier, toggleCashierActive } from '../db/database';
import { pilihFoto, simpanFoto } from '../foto';
import { Check, ChevronRight, CloudUpload, Images, Printer, QrCode, Store, Users } from '../ikon';
import { pesanGalat, useKasir } from '../keadaan';
import { BarisSakelar, Layar } from '../layar';
import { exportLocalBackup, importLocalBackup, listGDriveBackups, restoreBackupFromGDrive, uploadBackupToGDrive } from '../services/backupService';
import { getPairedPrinters, printTestReceipt } from '../services/printerService';
import type { GDriveBackupFile, PairedPrinter, PaperSize } from '../types/models';
import { Baris, Daftar, Isian, J, Ket, Kosong, Lembar, Pesan, Pil, R, s, T, Tombol, W } from '../ui';
import { formatDateTimeId, formatFileSize } from '../utils/format';

WebBrowser.maybeCompleteAuthSession();
const waktu = (iso: string) => formatDateTimeId(iso).replace(' · ', ', ');

export function Toko() {
  const { toko, kasir, buka, aturToko } = useKasir(), panah = <ChevronRight color={W.teksKedua} />, abu = W.teksKedua;
  return (
    <Layar tab judul="Toko">
      <Daftar>
        <Baris atas kiri={<Store color={abu} />} judul={toko.tenantName} ket={[toko.tenantAddress, toko.tenantPhone].filter(Boolean).join('\n') || 'Isi alamat dan nomor HP'} kanan={panah} onPress={() => buka({ nama: 'profil' })} />
        <Baris kiri={<QrCode color={abu} />} judul="QRIS" ket={toko.qrisImageUri ? 'Siap dipakai' : 'Belum ada gambar'} kanan={panah} onPress={() => buka({ nama: 'qris' })} />
        <Baris kiri={<Printer color={abu} />} judul="Printer struk" ket={toko.printerName ? `${toko.printerName}, ${toko.paperSize} mm` : 'Belum dipilih'} kanan={panah} onPress={() => buka({ nama: 'printer' })} />
        <Baris kiri={<Users color={abu} />} judul="Shift dan kasir" ket={toko.shiftEnabled ? `${kasir.filter((k) => k.isActive).length} kasir` : 'Tidak dipakai'} kanan={panah} onPress={() => buka({ nama: 'kasir' })} />
        <Baris kiri={<CloudUpload color={abu} />} judul="Cadangan data" ket={toko.lastBackupAt ? `Terakhir ${waktu(toko.lastBackupAt)}` : 'Belum pernah dicadangkan'} kanan={panah} onPress={() => buka({ nama: 'backup' })} />
      </Daftar>
      <Daftar><BarisSakelar atas judul={`Bulatkan total ke ${rp(toko.roundingStep)}`} ket="Bisa diubah lagi di setiap nota." nilai={toko.roundingEnabled} ubah={(v) => { void aturToko({ roundingEnabled: v }); }} /></Daftar>
      <Ket tengah>PageFresh, dibuat oleh PageDev. Semua data tersimpan di HP ini.</Ket>
    </Layar>
  );
}

export function Profil() {
  const { toko, aturToko, kembali, beriKabar } = useKasir();
  const [nama, aturNama] = useState(toko.tenantName), [alamat, aturAlamat] = useState(toko.tenantAddress), [hp, aturHp] = useState(toko.tenantPhone), [kaki, aturKaki] = useState(toko.receiptFooter), [salah, aturSalah] = useState('');
  const simpan = async () => {
    if (!nama.trim()) { aturSalah('Isi nama tokonya.'); return; }
    try { await aturToko({ tenantName: nama.trim(), tenantAddress: alamat.trim(), tenantPhone: hp.trim(), receiptFooter: kaki.trim() }); beriKabar('Profil toko disimpan'); kembali(); } catch { beriKabar('Belum tersimpan. Coba lagi.', 'bahaya'); }
  };
  return (
    <Layar kembali judul="Profil toko" bawah={<Tombol besar teks="Simpan profil" onPress={simpan} />}>
      <Ket>Nama, alamat, dan nomor HP tercetak di struk.</Ket>
      <Isian label="Nama toko" nilai={nama} ubah={(v) => { aturNama(v); aturSalah(''); }} salah={salah} />
      <Isian label="Alamat" nilai={alamat} ubah={aturAlamat} maks={80} /><Isian label="Nomor HP" nilai={hp} ubah={aturHp} maks={20} />
      <Isian label="Pesan di bawah struk" nilai={kaki} ubah={aturKaki} maks={120} banyak />
    </Layar>
  );
}

export function Qris() {
  const { toko, aturToko, beriKabar } = useKasir();
  const pilih = async () => { try { const u = await pilihFoto('galeri', false); if (u) { await aturToko({ qrisImageUri: await simpanFoto(u) }); beriKabar('Gambar QRIS disimpan'); } } catch (e) { beriKabar(pesanGalat(e, 'Gambar belum tersimpan. Coba lagi.'), 'bahaya'); } };
  return (
    <Layar kembali judul="QRIS" bawah={<Tombol besar Ikon={Images} teks={toko.qrisImageUri ? 'Ganti gambar' : 'Pilih gambar QRIS'} onPress={pilih} />}>
      {toko.qrisImageUri ? <Image source={{ uri: toko.qrisImageUri }} accessibilityLabel="QRIS toko" resizeMode="contain" style={g.qris} /> : <Kosong Ikon={QrCode} judul="Belum ada gambar QRIS" ket="Simpan gambar QRIS dari bank atau dompet digital ke galeri, lalu pilih di sini." />}
      <Ket>Pembeli memindai gambar ini saat membayar. PageFresh tidak memeriksa uangnya, jadi cek dulu di aplikasi bank.</Ket>
    </Layar>
  );
}

export function KasirLayar() {
  const { toko, kasir, aturToko, segarkan, beriKabar, shift } = useKasir(), [baru, aturBaru] = useState(''), [salah, aturSalah] = useState('');
  const coba = async (f: () => Promise<unknown>, kabar: string) => { try { await f(); await segarkan(); if (kabar) beriKabar(kabar); return true; } catch { beriKabar('Belum tersimpan. Coba lagi.', 'bahaya'); return false; } };
  const tambah = async () => {
    const n = baru.trim();
    if (!n) { aturSalah('Isi nama kasirnya.'); return; }
    if (kasir.some((k) => k.name.toLowerCase() === n.toLowerCase())) { aturSalah('Nama ini sudah ada.'); return; }
    if (await coba(() => addCashier(n), 'Kasir ditambah')) aturBaru('');
  };
  return (
    <Layar kembali judul="Shift dan kasir">
      <Daftar><BarisSakelar atas judul="Pakai shift" ket="Cocok bila kasirnya bergantian. Nama kasir tercetak di struk." nilai={toko.shiftEnabled} ubah={(v) => { if (!v && shift) { beriKabar('Tutup dulu shift yang masih buka', 'awas'); return; } void aturToko({ shiftEnabled: v }); }} /></Daftar>
      {toko.shiftEnabled && <>
        <T gaya="subjudul" style={g.bagian}>Nama kasir</T>
        <Daftar>{kasir.map((k, i) => <BarisSakelar key={k.id} atas={i === 0} judul={k.name} ket={k.isActive ? undefined : 'Tidak aktif'} nilai={k.isActive} ubah={(v) => { if (!v && kasir.filter((x) => x.isActive).length === 1) { beriKabar('Harus ada satu kasir yang aktif', 'awas'); return; } void coba(() => toggleCashierActive(k.id, v), ''); }} />)}</Daftar>
        <Isian label="Tambah kasir" nilai={baru} ubah={(v) => { aturBaru(v); aturSalah(''); }} contoh="Siti" maks={20} salah={salah} /><Tombol jenis="garis" teks="Tambah kasir" onPress={tambah} />
      </>}
    </Layar>
  );
}

export function PrinterLayar() {
  const { toko, aturToko, beriKabar } = useKasir(), [daftar, aturDaftar] = useState<PairedPrinter[] | null>(null), [salah, aturSalah] = useState(''), [sibuk, aturSibuk] = useState('');
  const cari = async () => { aturSibuk('cari'); aturSalah(''); try { aturDaftar(await getPairedPrinters()); } catch (e) { aturSalah(pesanGalat(e, 'Printer belum bisa dicari. Nyalakan Bluetooth lalu coba lagi.')); } finally { aturSibuk(''); } };
  const uji = async () => { aturSibuk('uji'); try { await printTestReceipt(toko); beriKabar('Struk percobaan dikirim'); } catch (e) { beriKabar(pesanGalat(e, 'Belum tercetak. Cek printernya.'), 'bahaya'); } finally { aturSibuk(''); } };
  const tampil = daftar ?? (toko.printerAddress ? [{ name: toko.printerName ?? 'Printer', address: toko.printerAddress }] : []);
  return (
    <Layar kembali judul="Printer struk" bawah={<><Tombol mati={sibuk !== ''} teks={sibuk === 'cari' ? 'Mencari' : 'Cari printer'} onPress={cari} />{toko.printerAddress ? <Tombol jenis="garis" mati={sibuk !== ''} teks={sibuk === 'uji' ? 'Mencetak' : 'Cetak percobaan'} onPress={uji} /> : null}</>}>
      {salah ? <Pesan>{salah}</Pesan> : null}
      {tampil.length ? <Daftar>{tampil.map((p, i) => <Baris key={p.address} atas={i === 0} judul={p.name} ket={p.address} kanan={p.address === toko.printerAddress ? <Check color={W.aksi} /> : undefined} onPress={() => { void aturToko({ printerName: p.name, printerAddress: p.address }); beriKabar(`${p.name} dipilih`); }} />)}</Daftar>
        : <Kosong Ikon={Printer} judul={daftar ? 'Printer tidak ditemukan' : 'Belum ada printer'} ket="Pasangkan printer lewat setelan Bluetooth HP dulu, lalu ketuk Cari printer." />}
      <T gaya="subjudul" style={g.bagian}>Lebar kertas</T>
      <View style={s.dua}>{([58, 80] as PaperSize[]).map((k) => <Pil key={k} teks={`${k} mm`} pilih={k === toko.paperSize} onPress={() => { void aturToko({ paperSize: k }); }} />)}</View>
      <Daftar><BarisSakelar atas judul="Cetak otomatis" ket="Struk langsung dicetak setelah bayar." nilai={toko.autoPrint} ubah={(v) => { void aturToko({ autoPrint: v }); }} /></Daftar>
    </Layar>
  );
}

const GOOGLE = { authorizationEndpoint: 'https://accounts.google.com/o/oauth2/v2/auth', tokenEndpoint: 'https://oauth2.googleapis.com/token' };
export function Backup() {
  const { toko, aturToko, muat, keTab, beriKabar } = useKasir();
  const [sibuk, aturSibuk] = useState(''), [token, aturToken] = useState<string | null>(null), [atur, aturAtur] = useState(false), [klien, aturKlien] = useState(toko.gdriveClientId), [yakin, aturYakin] = useState<'berkas' | GDriveBackupFile | null>(null);
  const clientId = toko.gdriveClientId.trim(), redirectUri = AuthSession.makeRedirectUri({ scheme: 'com.pagefresh.pos' });
  const [permintaan, jawaban, masuk] = AuthSession.useAuthRequest({ clientId: clientId || 'missing-client-id', scopes: ['https://www.googleapis.com/auth/drive.file'], redirectUri, responseType: AuthSession.ResponseType.Code, usePKCE: true }, GOOGLE);
  useEffect(() => {
    if (jawaban?.type !== 'success' || !jawaban.params.code || !permintaan?.codeVerifier || !clientId) return;
    AuthSession.exchangeCodeAsync({ clientId, code: jawaban.params.code, redirectUri, extraParams: { code_verifier: permintaan.codeVerifier } }, GOOGLE)
      .then((t) => { aturToken(t.accessToken); beriKabar('Google Drive terhubung'); }, () => beriKabar('Google Drive belum terhubung. Cek Client ID.', 'bahaya'));
    // Hanya dijalankan saat Google mengirim jawaban baru.
  }, [jawaban]);
  const coba = async (nama: string, f: () => Promise<void>, buruk: string) => { aturSibuk(nama); try { await f(); } catch (e) { beriKabar(pesanGalat(e, buruk), 'bahaya'); } finally { aturSibuk(''); } };
  const tercatat = (ukuran: number) => aturToko({ lastBackupAt: new Date().toISOString(), lastBackupSizeBytes: ukuran });
  const pulih = () => { muat(); keTab('jualan'); beriKabar('Data dipulihkan'); };
  const simpan = () => coba('simpan', async () => tercatat(await exportLocalBackup()), 'Cadangan belum dibuat. Coba lagi.');
  const pulihkan = () => { const y = yakin; aturYakin(null); void coba('pulih', async () => { if (y === 'berkas') { if (await importLocalBackup()) pulih(); } else if (y && token) { await restoreBackupFromGDrive(token, y.id); pulih(); } }, 'Data belum dipulihkan. Cek berkasnya.'); };
  const drive = () => { if (!clientId) { aturAtur(true); return; } if (!token) { void coba('drive', async () => { await masuk(); }, 'Google Drive belum terbuka.'); return; } void coba('drive', async () => { await tercatat((await uploadBackupToGDrive(token)).sizeBytes); beriKabar('Cadangan tersimpan di Google Drive'); }, 'Cadangan belum terkirim. Cek internet.'); };
  const dariDrive = () => token && coba('drive', async () => { const [baru] = await listGDriveBackups(token); if (baru) aturYakin(baru); else beriKabar('Belum ada cadangan di Google Drive', 'awas'); }, 'Google Drive belum terbaca. Cek internet.');
  return (
    <Layar kembali judul="Cadangan data" bawah={<Tombol besar mati={sibuk !== ''} teks={sibuk === 'simpan' ? 'Membuat cadangan' : 'Simpan cadangan'} onPress={simpan} />}>
      <Pesan jenis={toko.lastBackupAt ? 'berhasil' : 'awas'}>{toko.lastBackupAt ? `Terakhir ${waktu(toko.lastBackupAt)}, ${formatFileSize(toko.lastBackupSizeBytes)}` : 'Data belum pernah dicadangkan.'}</Pesan>
      <T>Simpan cadangan ke WhatsApp, Google Drive, atau kartu memori. Kalau HP hilang atau rusak, data jualan bisa dipulihkan dari berkas itu.</T>
      <Tombol jenis="garis" mati={sibuk !== ''} teks="Pulihkan dari berkas" onPress={() => aturYakin('berkas')} />
      <T gaya="subjudul" style={g.bagian}>Google Drive</T>
      <Ket>{token ? 'Terhubung. Cadangan disimpan di folder PageFresh Backups.' : clientId ? 'Hubungkan akun Google untuk menyimpan langsung dari sini.' : 'Perlu disiapkan sekali dengan Client ID dari Google Cloud.'}</Ket>
      <Tombol jenis="garis" mati={sibuk !== ''} teks={!clientId ? 'Siapkan Google Drive' : token ? 'Simpan ke Google Drive' : 'Hubungkan Google Drive'} onPress={drive} />
      {token ? <Tombol jenis="garis" mati={sibuk !== ''} teks="Pulihkan dari Google Drive" onPress={dariDrive} /> : null}
      <Lembar buka={atur} tutup={() => aturAtur(false)} judul="Siapkan Google Drive">
        <Isian label="Google Client ID" nilai={klien} ubah={aturKlien} maks={120} ket="Salin dari Google Cloud Console, jenis Android." />
        <Tombol teks="Simpan" onPress={() => { void aturToko({ gdriveClientId: klien.trim() }); aturAtur(false); }} />
      </Lembar>
      <Lembar buka={yakin !== null} tutup={() => aturYakin(null)} judul="Ganti semua data?">
        <T>Produk, nota, dan laporan di HP ini diganti dengan isi cadangan{yakin && yakin !== 'berkas' ? ` ${waktu(yakin.modifiedTime)}` : ''}. Data yang sekarang hilang. Simpan cadangan dulu kalau masih diperlukan.</T>
        <Tombol jenis="bahaya" teks={yakin === 'berkas' ? 'Pilih berkas cadangan' : 'Ganti semua data'} onPress={pulihkan} /><Tombol jenis="garis" teks="Jangan ganti" onPress={() => aturYakin(null)} />
      </Lembar>
    </Layar>
  );
}

const g = StyleSheet.create({ bagian: { marginTop: J[3] }, qris: { width: '100%', height: 340, borderRadius: R.s, backgroundColor: '#FFFFFF' } });
