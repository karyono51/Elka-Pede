import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Akun } from '../entities/akun';
import { Absensi, repoContoh } from '../features/absensi';
import logo from '../assets/logo-medina.png';
import '../shared/ui/dasar.css';

const repo = repoContoh();
const CONTOH: Akun[] = [
  { id: 'g1', nama: 'Guru Contoh', peran: 'guru', sekolah: 'MEDINA' },
  { id: 's1', nama: 'Siswa Contoh A', peran: 'siswa', sekolah: 'MEDINA', rombel: 'X TSM 1' },
];

/** Masuk contoh. Ganti dengan sesi Appwrite; izin data tetap ditegakkan di server. */
function App() {
  const [akun, setAkun] = useState<Akun | null>(null);
  return (
    <>
      <header>
        <p className="bsm" lang="ar" dir="rtl">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</p>
        <div className="identitas">
          <img src={logo} alt="Logo SMKS Medina Bandung" width="56" height="56" />
          <div>
            <h1>{akun ? akun.nama : 'Ruang Vokasi'}</h1>
            <span>{akun ? (akun.peran === 'siswa' ? akun.rombel ?? 'Siswa' : 'Guru') : 'SMKS Medina Bandung'}</span>
          </div>
          {akun && <button onClick={() => setAkun(null)}>Keluar</button>}
        </div>
      </header>
      <main>
        {akun ? <Absensi akun={akun} repo={repo} /> : (
          <>
            <h2>Belajar, berkarya, dan berkompetensi</h2>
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
