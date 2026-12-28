#!/usr/bin/env node
// Menyiapkan proyek Appwrite kosong: database, koleksi, dan admin pertama. Aman diulang (yang sudah ada dilewati).
import readline from 'node:readline';

const ENDPOINT = 'https://sgp.cloud.appwrite.io/v1', PROJECT = '6b319ace003d91f91350';
let sembunyi = false;
const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
rl._writeToOutput = s => { if (!sembunyi) process.stdout.write(s); };
const tanya = (t, rahasia = false) => new Promise(ok => {
  rl.question(t, j => { sembunyi = false; if (rahasia) process.stdout.write('\n'); ok(j.trim()); });
  sembunyi = rahasia;
});

const KEY = process.env.APPWRITE_API_KEY || await tanya('API key (tidak tampil): ', true);
async function api(metode, jalur, isi) {
  const r = await fetch(ENDPOINT + jalur, { method: metode, headers: { 'content-type': 'application/json', 'x-appwrite-project': PROJECT, 'x-appwrite-key': KEY }, body: isi && JSON.stringify(isi) });
  const j = await r.json().catch(() => ({}));
  if (r.ok || r.status === 409) return { ...j, ada: r.status === 409 };
  throw new Error(`${metode} ${jalur}: ${r.status} ${j.message || ''}`);
}

const baca = ['read("label:admin")', 'read("label:guru")'];
// Periksa dulu: paket gratis menolak "buat database" dengan 403 walau tbsm sudah ada.
const { databases } = await api('GET', '/tablesdb');
if (!databases.some(d => d.$id === 'tbsm')) {
  if (databases.length) { console.error(`Database "tbsm" belum ada, yang ada: ${databases.map(d => d.$id).join(', ')}. Kirim daftar ini sebelum menghapus apa pun.`); process.exit(1); }
  await api('POST', '/tablesdb', { databaseId: 'tbsm', name: 'tbsm' });
}
const KOLOM = {
  akun: { nama: 128, username: 64, email: 128, peran: 64, kelas: 16, sekolah: 16, aktif: 'boolean' },
  observasi: { tipe: 16, tanggal: 10, kategori: 16, payload: 20000, guruId: 64, guru: 128, mapel: 128, kelas: 16, pengamat: 128, pengamatId: 64, skor: 'integer', ts: 'integer' },
};
for (const [id, kolom] of Object.entries(KOLOM)) {
  await api('POST', '/tablesdb/tbsm/tables', { tableId: id, name: id, permissions: baca, rowSecurity: true });
  const penulis = id === 'akun' ? ['admin'] : ['admin', 'guru'];
  const izin = [...baca, ...penulis.flatMap(p => [`create("label:${p}")`, `update("label:${p}")`])];
  await api('PUT', `/tablesdb/tbsm/tables/${id}`, { name: id, permissions: izin, rowSecurity: true });
  for (const [key, jenis] of Object.entries(kolom)) {
    const tipe = typeof jenis === 'number' ? 'string' : jenis;
    await api('POST', `/tablesdb/tbsm/tables/${id}/columns/${tipe}`, { key, required: false, ...(tipe === 'string' ? { size: jenis } : {}) });
  }
  console.log(`Koleksi ${id} siap.`);
}
// Kolom dibuat di latar belakang oleh Appwrite; tunggu sampai semuanya tersedia.
for (let i = 0; ; i++) {
  const k = await api('GET', '/tablesdb/tbsm/tables/akun/columns');
  if (k.columns.every(a => a.status === 'available')) break;
  if (i > 30) throw new Error('Kolom belum siap. Jalankan skrip ini sekali lagi.');
  await new Promise(r => setTimeout(r, 2000));
}

await api('POST', '/tablesdb/tbsm/tables/akun/indexes', { key: 'email', type: 'key', columns: ['email'] });

// Data admin hanya ditanyakan kalau belum ada satu pun admin.
const { users } = await api('GET', '/users');
if (users.some(u => u.labels?.includes('admin'))) {
  console.log('Selesai. Admin sudah ada, tidak dibuat lagi.');
  process.exit(0);
}
const email = (await tanya('Email admin: ')).toLowerCase();
const nama = await tanya('Nama admin: ');
const sandi = await tanya('Sandi admin, minimal 8 karakter (tidak tampil): ', true);
if (!email.includes('@') || !nama || sandi.length < 8) { console.error('Isian belum lengkap.'); process.exit(1); }

const baru = await api('POST', '/users', { userId: 'unique()', email, password: sandi, name: nama });
const id = baru.ada ? (await api('GET', `/users?search=${encodeURIComponent(email)}`)).users.find(u => u.email === email)?.$id : baru.$id;
if (!id) throw new Error('Akun login tidak ditemukan.');
if (baru.ada) console.log('Email sudah punya login; sandi lama tidak diubah.');
await api('PUT', `/users/${id}/labels`, { labels: ['admin'] });
await api('POST', '/tablesdb/tbsm/tables/akun/rows', { rowId: id, data: { nama, email, username: email.split('@')[0], peran: 'admin', sekolah: 'ALL', aktif: true }, permissions: [`read("user:${id}")`] });
console.log('Selesai. Admin pertama siap.');
rl.close();
