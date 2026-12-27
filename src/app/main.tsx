import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { Akun } from '../entities/akun';
import { Absensi, repoContoh } from '../features/absensi';
import '../shared/ui/dasar.css';

const repo = repoContoh();
const CONTOH: Akun[] = [
  { id: 'g1', nama: 'Guru Contoh', peran: 'guru', sekolah: 'MEDINA' },
  { id: 's1', nama: 'Siswa Contoh A', peran: 'siswa', sekolah: 'MEDINA' },
];

/** Masuk contoh. Ganti dengan sesi Appwrite; izin data tetap ditegakkan di server. */
function App() {
  const [akun, setAkun] = useState<Akun | null>(null);
  return (
    <>
      <header>
        <h1>Ruang Vokasi</h1>
        {akun && <button onClick={() => setAkun(null)}>Keluar</button>}
      </header>
      <main>
        {akun ? <Absensi akun={akun} repo={repo} /> : CONTOH.map(a => (
          <button className="masuk" key={a.id} onClick={() => setAkun(a)}>Masuk sebagai {a.peran}</button>
        ))}
      </main>
    </>
  );
}
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
