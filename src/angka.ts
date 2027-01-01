// Angka dan rupiah. Diambil dari PageIce.
export const angka = (s: string) => Number(s.replace(/\D/g, '').slice(0, 9)) || 0;
export const adaAngka = (s: string) => /\d/.test(s);
export const ribu = (n: number) =>
  (n < 0 ? '-' : '') + String(Math.abs(Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const rp = (n: number) => (n < 0 ? '-Rp' : 'Rp') + ribu(Math.abs(n));
