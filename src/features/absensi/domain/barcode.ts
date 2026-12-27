/** Format kartu siswa aplikasi lama: TBSM|id|kode. Jangan diubah, kartu yang sudah dicetak bergantung padanya. */
export function kodeCek(id: string): string {
  let h = 5381;
  for (const ch of `tbsm:${id}`) h = ((h << 5) + h + ch.charCodeAt(0)) >>> 0;
  return h.toString(36).slice(-4);
}
export function uraiBarcode(teks: string): string | null {
  const [awal, id, cek, lebih] = teks.trim().split('|');
  return awal === 'TBSM' && id && lebih === undefined && cek === kodeCek(id) ? id : null;
}
