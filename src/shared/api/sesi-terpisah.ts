// Ruang Vokasi lama berbagi alamat (origin) dengan aplikasi ini, dan SDK Appwrite menyimpan sesi cadangan
// dengan satu nama kunci: cookieFallback. Di halaman ini saja, kunci itu diganti nama agar tidak saling menimpa.
const ganti = (k: string) => (k === 'cookieFallback' ? 'cookieFallback-elka' : k);
const P = Storage.prototype;
const ambil = P.getItem, tulis = P.setItem, hapus = P.removeItem;
P.getItem = function (k) { return ambil.call(this, ganti(k)); };
P.setItem = function (k, v) { tulis.call(this, ganti(k), v); };
P.removeItem = function (k) { hapus.call(this, ganti(k)); };
export {};
