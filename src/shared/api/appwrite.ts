import { Account, Client, Databases, Functions, Query, ExecutionMethod, type Models } from 'appwrite';

// Alamat dan ID proyek bukan rahasia (aplikasi lama juga mengirimnya ke peramban). API key tidak boleh ada di sini.
const klien = new Client().setEndpoint('https://sgp.cloud.appwrite.io/v1').setProject('6b08f9a2001e88fb5ac6');
const akun = new Account(klien), db = new Databases(klien), fungsi = new Functions(klien);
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
export const sudahMasuk = () => akun.get().then(() => true, () => false);

/** Profil dari fungsi server akun-admin, sama seperti aplikasi lama. */
export async function profil(): Promise<Record<string, unknown>> {
  const r = await fungsi.createExecution('akun-admin', JSON.stringify({ action: 'profil' }), false, '/', ExecutionMethod.POST, { 'content-type': 'application/json' });
  const j = JSON.parse(r.responseBody || '{}') as { ok?: boolean; doc?: Record<string, unknown>; error?: string };
  if (j.ok && j.doc) return j.doc;
  throw new Error(j.error || 'Profil akun tidak bisa dimuat.');
}
