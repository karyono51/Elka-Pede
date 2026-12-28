import './sesi-terpisah';
import { Account, Client, Databases, ID, Query, type Models } from 'appwrite';

// Alamat dan ID proyek bukan rahasia (aplikasi lama juga mengirimnya ke peramban). API key tidak boleh ada di sini.
const klien = new Client().setEndpoint('https://sgp.cloud.appwrite.io/v1').setProject('6b319ace003d91f91350');
const akun = new Account(klien), db = new Databases(klien);
export type Dokumen = Models.Document & Record<string, unknown>;

export async function semua(koleksi: string): Promise<Dokumen[]> {
  const hasil: Dokumen[] = [];
  for (let kursor = ''; ;) {
    const r = await db.listDocuments('tbsm', koleksi, [Query.limit(500), ...(kursor ? [Query.cursorAfter(kursor)] : [])]);
    hasil.push(...(r.documents as Dokumen[]));
    if (r.documents.length < 500) return hasil;
    kursor = r.documents[r.documents.length - 1]!.$id;
  }
}
export async function masuk(email: string, sandi: string) {
  try { await akun.createEmailPasswordSession(email, sandi); } catch (e) {
    if (!/session is active|session.*prohibited|already_exists/i.test(String(e))) throw e;
    await akun.deleteSession('current');
    await akun.createEmailPasswordSession(email, sandi);
  }
}
export const keluar = () => akun.deleteSession('current').catch(() => undefined);
/** Hanya 401 yang berarti belum masuk. Galat jaringan diteruskan supaya sesi tidak dianggap hilang. */
export const sudahMasuk = () => akun.get().then(() => true, (e: unknown) => { if ((e as { code?: number }).code === 401) return false; throw e; });
export const galatJaringan = (e: unknown) => /failed to fetch|networkerror|load failed|network request/i.test(String(e));

/** Profil dibaca langsung dari koleksi akun; izin baca diatur per dokumen di Appwrite. */
export async function profil(): Promise<Record<string, unknown>> {
  const saya = await akun.get();
  const r = await db.listDocuments('tbsm', 'akun', [Query.equal('email', [saya.email.toLowerCase()])]);
  const d = r.documents[0] as Dokumen | undefined;
  if (!d) throw new Error('Email ini belum terdaftar. Hubungi admin.');
  if (d.aktif === false) throw new Error('Akun dinonaktifkan. Hubungi admin.');
  return d;
}
export const tambah = (koleksi: string, data: Record<string, unknown>) => db.createDocument('tbsm', koleksi, ID.unique(), data);
export const ambil = (koleksi: string, id: string): Promise<Dokumen | null> =>
  db.getDocument('tbsm', koleksi, id).then(d => d as Dokumen, (e: unknown) => { if ((e as { code?: number }).code === 404) return null; throw e; });
export const tulis = (koleksi: string, id: string, data: Record<string, unknown>, baru: boolean) =>
  baru ? db.createDocument('tbsm', koleksi, id, data) : db.updateDocument('tbsm', koleksi, id, data);
