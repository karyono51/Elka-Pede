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

const email = (await tanya('Email admin: ')).toLowerCase();
const nama = await tanya('Nama admin: ');
const sandi = await tanya('Sandi admin, minimal 8 karakter (tidak tampil): ', true);
if (!email.includes('@') || !nama || sandi.length < 8) { console.error('Isian belum lengkap.'); process.exit(1); }

const baca = ['read("label:admin")', 'read("label:guru")'];
await api('POST', '/databases', { databaseId: 'tbsm', name: 'tbsm' });
const KOLOM = {
  akun: { nama: 128, username: 64, email: 128, peran: 64, kelas: 16, sekolah: 16, aktif: 'boolean' },
  observasi: { tipe: 16, tanggal: 10, kategori: 16, payload: 20000, guruId: 64, guru: 128, mapel: 128, kelas: 16, pengamat: 128, pengamatId: 64, skor: 'integer', ts: 'integer' },
};
for (const [id, kolom] of Object.entries(KOLOM)) {
  await api('POST', '/databases/tbsm/collections', { collectionId: id, name: id, permissions: baca, documentSecurity: true });
  const izin = id === 'akun' ? [...baca, 'create("label:admin")', 'update("label:admin")'] : baca;
  await api('PUT', `/databases/tbsm/collections/${id}`, { name: id, permissions: izin, documentSecurity: true });
  for (const [key, jenis] of Object.entries(kolom)) {
    const tipe = typeof jenis === 'number' ? 'string' : jenis;
    await api('POST', `/databases/tbsm/collections/${id}/attributes/${tipe}`, { key, required: false, ...(tipe === 'string' ? { size: jenis } : {}) });
  }
  console.log(`Koleksi ${id} siap.`);
}
// Kolom dibuat di latar belakang oleh Appwrite; tunggu sampai semuanya tersedia.
for (let i = 0; ; i++) {
  const k = await api('GET', '/databases/tbsm/collections/akun/attributes');
  if (k.attributes.every(a => a.status === 'available')) break;
  if (i > 30) throw new Error('Kolom belum siap. Jalankan skrip ini sekali lagi.');
  await new Promise(r => setTimeout(r, 2000));
}

await api('POST', '/databases/tbsm/collections/akun/indexes', { key: 'email', type: 'key', attributes: ['email'] });

const baru = await api('POST', '/users', { userId: 'unique()', email, password: sandi, name: nama });
const id = baru.ada ? (await api('GET', `/users?search=${encodeURIComponent(email)}`)).users.find(u => u.email === email)?.$id : baru.$id;
if (!id) throw new Error('Akun login tidak ditemukan.');
if (baru.ada) console.log('Email sudah punya login; sandi lama tidak diubah.');
await api('PUT', `/users/${id}/labels`, { labels: ['admin'] });
await api('POST', '/databases/tbsm/collections/akun/documents', { documentId: id, data: { nama, email, username: email.split('@')[0], peran: 'admin', sekolah: 'ALL', aktif: true }, permissions: [`read("user:${id}")`] });
console.log('Selesai. Admin pertama siap.');
rl.close();
