// Foto dari kamera atau galeri hanya tersimpan sementara. Salin ke folder aplikasi supaya tidak hilang.
import * as FileSystem from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';

const FOLDER = `${FileSystem.documentDirectory}pagefresh-photos/`;

export async function pilihFoto(dari: 'kamera' | 'galeri', kotak = true): Promise<string | null> {
  const opsi: ImagePicker.ImagePickerOptions = { allowsEditing: kotak, aspect: [1, 1], quality: 0.65 };
  if (dari === 'kamera' && !(await ImagePicker.requestCameraPermissionsAsync()).granted) {
    throw new Error('Izin kamera belum diberikan. Nyalakan di setelan HP.');
  }
  const hasil = dari === 'kamera' ? await ImagePicker.launchCameraAsync(opsi) : await ImagePicker.launchImageLibraryAsync(opsi);
  return hasil.canceled ? null : hasil.assets?.[0]?.uri ?? null;
}

export async function simpanFoto(uri: string | null): Promise<string | null> {
  if (!uri || uri.startsWith(FOLDER)) return uri;
  await FileSystem.makeDirectoryAsync(FOLDER, { intermediates: true });
  const tujuan = `${FOLDER}foto-${Date.now()}.${uri.toLowerCase().match(/\.(png|jpe?g|webp)$/)?.[1] ?? 'jpg'}`;
  await FileSystem.copyAsync({ from: uri, to: tujuan });
  return tujuan;
}
