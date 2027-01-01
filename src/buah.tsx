// Gambar buah bawaan, dipilih dari nama produk. Bila toko punya foto sendiri, foto itu yang dipakai.
import type { ReactNode } from 'react';
import { Image, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';
import { R, W } from './ui';

const DAUN = '#4E8B3A', BATANG = '#6B4A2B';
const daun = <Path d="M34 15c2-7 9-9 15-8-1 7-8 11-15 8Z" fill={DAUN} />;
const tangkai = <Path d="M32 19c0-4 1-7 3-10" stroke={BATANG} strokeWidth={3} strokeLinecap="round" fill="none" />;
const kilau = <Path d="M17 34c0-5 3-9 7-11" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" fill="none" opacity={0.55} />;
const bulat = (warna: string, titik?: string) => <><Circle cx={32} cy={37} r={21} fill={warna} />{titik ? <G fill={titik}><Circle cx={39} cy={44} r={1.3} /><Circle cx={44} cy={37} r={1.3} /><Circle cx={33} cy={50} r={1.3} /><Circle cx={26} cy={45} r={1.3} /></G> : null}{tangkai}{daun}{kilau}</>;
const apel = (warna: string) => <><Path d="M32 19c6-4 21-4 21 14 0 12-8 24-15 24-3 0-4-1-6-1s-3 1-6 1c-7 0-15-12-15-24 0-18 15-18 21-14Z" fill={warna} />{tangkai}{daun}{kilau}</>;
const belah = (kulit: string, tepi: string, isi: string, biji: string) => <><Path d="M6 26a27 27 0 0 0 52 0Z" fill={kulit} /><Path d="M10 26a23 23 0 0 0 44 0Z" fill={tepi} /><Path d="M13 26a20 20 0 0 0 38 0Z" fill={isi} /><G fill={biji}><Ellipse cx={24} cy={31} rx={1.6} ry={2.4} /><Ellipse cx={32} cy={35} rx={1.6} ry={2.4} /><Ellipse cx={40} cy={31} rx={1.6} ry={2.4} /></G></>;
const anggur = (warna: string) => <><G fill={warna}><Circle cx={20} cy={27} r={8} /><Circle cx={33} cy={25} r={8} /><Circle cx={45} cy={28} r={8} /><Circle cx={26} cy={39} r={8} /><Circle cx={39} cy={39} r={8} /><Circle cx={32} cy={51} r={8} /></G><G fill="#fff" opacity={0.45}><Circle cx={17} cy={24} r={2} /><Circle cx={30} cy={22} r={2} /><Circle cx={42} cy={25} r={2} /><Circle cx={23} cy={36} r={2} /><Circle cx={36} cy={36} r={2} /></G><Path d="M33 18c0-4 1-7 3-10" stroke={BATANG} strokeWidth={3} strokeLinecap="round" fill="none" />{daun}</>;
const lonjong = (warna: string, bayang: string) => <><Path d="M43 14c11 5 14 18 8 29-6 10-20 15-31 11C9 50 7 39 14 31c6-7 9-8 14-13 4-4 9-6 15-4Z" fill={warna} /><Path d="M43 14c11 5 14 18 8 29-3 5-7 8-12 10 8-12 10-27 4-39Z" fill={bayang} opacity={0.55} /><Path d="M42 15c0-3 1-6 3-8" stroke={BATANG} strokeWidth={3} strokeLinecap="round" fill="none" /><Path d="M45 9c4-4 9-4 13-1-4 5-9 5-13 1Z" fill={DAUN} /><Path d="M17 38c2-4 6-7 9-9" stroke="#fff" strokeWidth={3.5} strokeLinecap="round" fill="none" opacity={0.6} /></>;
const pisang = <><Path d="M14 12c1 20 12 34 38 36 3 0 4 4 1 6C30 62 8 42 9 14Z" fill="#F7C62F" /><Path d="M12 30c6 15 20 24 41 23C31 62 15 48 12 30Z" fill="#DFA317" /><Path d="M8 14l1-6h5l1 5Z" fill={BATANG} /></>;
const potong = <><Path d="M12 26h40l-4 28a4 4 0 0 1-4 3H20a4 4 0 0 1-4-3Z" fill="#fff" stroke="#C9BECE" strokeWidth={2} /><G><Rect x={17} y={33} width={13} height={12} rx={3} fill="#E4453F" /><Rect x={33} y={31} width={13} height={12} rx={3} fill="#F5A81C" /><Rect x={25} y={44} width={13} height={10} rx={3} fill="#8CBF4B" /></G><Rect x={9} y={20} width={46} height={8} rx={4} fill="#C9BECE" /></>;
const parsel = <><G><Circle cx={22} cy={27} r={9} fill="#F58220" /><Circle cx={42} cy={27} r={9} fill="#D0342C" /><Circle cx={32} cy={22} r={9} fill="#8CBF4B" /></G><Path d="M14 30C14 2 50 2 50 30" stroke="#8A5A2B" strokeWidth={3} fill="none" /><Path d="M9 30h46l-5 23a5 5 0 0 1-5 4H19a5 5 0 0 1-5-4Z" fill="#B9803F" /><Path d="M11 38h42M13 46h38" stroke="#8A5A2B" strokeWidth={2} /></>;
const nanas = <><Path d="M32 22C26 16 22 10 23 5c4 2 7 5 9 10 2-5 5-8 9-10 1 5-3 11-9 17Z" fill={DAUN} /><Ellipse cx={32} cy={40} rx={15} ry={19} fill="#F0A91F" /><Path d="M20 30l24 20M18 40l16 16M30 22l16 14M44 30L20 50M46 40L30 56M34 22L18 36" stroke="#B9760C" strokeWidth={1.8} /></>;

// Urutan penting: nama yang lebih khusus diperiksa dulu.
const GAMBAR: [RegExp, ReactNode][] = [
  [/parsel|parcel|hampers|keranjang/i, parsel], [/potong|rujak|salad|cup/i, potong],
  [/semangka kuning/i, belah('#2F7A3B', '#E9F3D8', '#F6C93B', '#2B1B17')], [/semangka/i, belah('#2F7A3B', '#E9F3D8', '#E4453F', '#2B1B17')],
  [/melon/i, belah('#A9B97A', '#DDE8B8', '#F4B26B', '#F9E3B8')], [/buah naga/i, belah('#D6336C', '#F7C6D6', '#FFF6F9', '#2B1B17')], [/pepaya/i, belah('#E59A2F', '#F7C26B', '#EE7B3A', '#2B1B17')],
  [/nanas/i, nanas], [/pisang/i, pisang], [/mangga/i, lonjong('#F5A81C', '#E2622B')], [/alpukat/i, lonjong('#5E8C3A', '#33591E')],
  [/anggur hijau|muscat/i, anggur('#9CC356')], [/anggur merah/i, anggur('#A8324A')], [/anggur|berry|beri/i, anggur('#5B2E83')],
  [/apel hijau/i, apel('#8CBF4B')], [/apel/i, apel('#D0342C')], [/pir\b|pear/i, apel('#C9CF6A')], [/jambu/i, apel('#E0647A')],
  [/lemon/i, bulat('#F7D038', '#D9AE12')], [/jeruk nipis|limau/i, bulat('#8CBF4B', '#6A9A30')], [/jeruk|sunkist|mandarin/i, bulat('#F58220', '#C95F0B')],
  [/manggis/i, bulat('#56235F')], [/salak|duku|kelengkeng|sawo/i, bulat('#B9803F')], [/delima|stroberi|strawberry|leci|rambutan/i, bulat('#D0342C', '#F3B3A9')],
];

export function GambarBuah({ nama, warna, foto, ukuran = 64, pudar }: { nama: string; warna: string; foto?: string | null; ukuran?: number; pudar?: boolean }) {
  if (foto) return <Image source={{ uri: foto }} resizeMode="cover" style={{ width: ukuran, height: ukuran, borderRadius: R.s, backgroundColor: W.permukaanTekan, opacity: pudar ? 0.45 : 1 }} />;
  const gambar = GAMBAR.find(([pola]) => pola.test(nama))?.[1] ?? bulat(warna);
  return <View style={{ width: ukuran, height: ukuran, opacity: pudar ? 0.45 : 1 }}><Svg width={ukuran} height={ukuran} viewBox="0 0 64 64">{gambar}</Svg></View>;
}
