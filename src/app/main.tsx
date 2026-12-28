import { StrictMode, useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Akun } from '../entities/akun';
import { Absensi, repoAppwrite, repoContoh } from '../features/absensi';
import { Siswa } from '../features/siswa/ui/Siswa';
import { keAkun } from '../entities/akun';
import { galatJaringan, keluar, masuk, profil, sudahMasuk } from '../shared/api/appwrite';
import logo from '../assets/logo-medina.png';
import '../shared/ui/dasar.css';

const contoh = repoContoh();
const akunAsli = async () => { const d = await profil(); return keAkun(String(d.$id ?? d.id), d); };
const CONTOH: Akun[] = [
  { id: 'g1', nama: 'Guru Contoh', peran: 'guru', sekolah: 'MEDINA' },
  { id: 's1', nama: 'Siswa Contoh A', peran: 'siswa', sekolah: 'MEDINA', rombel: 'X TSM 1' },
];

/** Masuk contoh. Ganti dengan sesi Appwrite; izin data tetap ditegakkan di server. */
function App() {
  const [akun, setAkun] = useState<Akun | null>(null);
  const [nyata, setNyata] = useState(false);
  const [menu, setMenu] = useState<'absensi' | 'siswa'>('absensi');
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState('');
  const buka = async (langkah: () => Promise<unknown>) => {
    setSibuk(true); setGalat('');
    try { await langkah(); setAkun(await akunAsli()); setNyata(true); }
    catch (e) {
      if (galatJaringan(e)) { setGalat('Server tidak terhubung. Periksa internet, lalu muat ulang halaman atau ketuk Masuk lagi.'); return; }
      await keluar(); setGalat(e instanceof Error ? e.message : 'Gagal masuk.');
    }
    finally { setSibuk(false); }
  };
  useEffect(() => {
    void sudahMasuk().then(
      ya => { if (ya) void buka(async () => {}); },
      () => setGalat('Server tidak terhubung. Periksa internet, lalu muat ulang halaman.'));
  }, []);
  const asli = useMemo(() => (akun && nyata ? repoAppwrite(akun) : null), [akun, nyata]);
  const tutup = () => { if (nyata) void keluar(); setNyata(false); setAkun(null); setMenu('absensi'); };
  return (
    <>
      <header>
        <p className="bsm" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
        <div className="identitas">
          <img src={logo} alt="Logo SMKS Medina Bandung" width="56" height="56" />
          <div>
            <h1>{akun ? akun.nama : 'Ruang Vokasi'}</h1>
            <span>{akun ? (akun.peran === 'siswa' ? akun.rombel ?? 'Siswa' : akun.peran === 'admin' ? 'Admin' : 'Guru') : 'SMKS Medina Bandung'}</span>
          </div>
          {akun && <button onClick={tutup}>Keluar</button>}
        </div>
      </header>
      <main>
        {nyata && akun?.peran === 'admin' && (
          <nav className="tab">
            {(['absensi', 'siswa'] as const).map(x => <button key={x} aria-pressed={menu === x} onClick={() => setMenu(x)}>{x === 'siswa' ? 'Data siswa' : 'Absensi'}</button>)}
          </nav>
        )}
        {akun ? menu === 'siswa' ? <Siswa /> : nyata && akun.peran === 'siswa'
          ? <p>Login berhasil. Rekap untuk siswa belum tersedia di Elka.</p>
          : <Absensi akun={akun} repo={asli ?? contoh} /> : (
          <>
            <h2>Belajar, berkarya, dan berkompetensi</h2>
            <form onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void buka(() => masuk(String(f.get('email')).trim(), String(f.get('sandi')))); }}>
              <input className="ket" name="email" type="email" required autoComplete="username" placeholder="Email" aria-label="Email" />
              <input className="ket" name="sandi" type="password" required autoComplete="current-password" placeholder="Sandi" aria-label="Sandi" />
              <button className="utama" disabled={sibuk}>{sibuk ? 'Memuat…' : 'Masuk'}</button>
              {galat && <p role="alert">{galat}</p>}
            </form>
            <p className="redup">Atau coba dengan data contoh:</p>
            {CONTOH.map(a => (
              <button className="masuk" key={a.id} onClick={() => setAkun(a)}>
                <strong>Masuk sebagai {a.peran}</strong>
                <span>{a.peran === 'guru' ? 'Isi dan rekap kehadiran kelas' : 'Lihat kehadiran saya'}</span>
              </button>
            ))}
          </>
        )}
      </main>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
