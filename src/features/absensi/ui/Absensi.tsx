import { useCallback, useEffect, useState } from 'react';
import type { Akun } from '../../../entities/akun';
import { gabung, type Catatan, type Status } from '../domain/rekap';
import type { RepoAbsensi } from '../data/repo';

const PILIHAN: Status[] = ['Hadir', 'Izin', 'Sakit', 'Alpa'];

export function Absensi({ akun, repo }: { akun: Akun; repo: RepoAbsensi }) {
  const tanggal = new Date().toLocaleDateString('en-CA');
  const [siswa, setSiswa] = useState<Akun[]>([]);
  const [data, setData] = useState<Catatan[]>([]);
  const [galat, setGalat] = useState('');
  const muat = useCallback(async () => {
    try {
      setSiswa(await repo.siswa(akun.sekolah));
      setData(gabung(await repo.catatan(tanggal)));
    } catch { setGalat('Data tidak terbaca. Periksa internet, lalu buka lagi.'); }
  }, [akun.sekolah, repo, tanggal]);
  useEffect(() => { void muat(); }, [muat]);

  const guru = akun.peran !== 'siswa';
  const tampil = guru ? siswa : siswa.filter(s => s.id === akun.id);
  return (
    <section>
      <h2>{guru ? 'Isi absen' : 'Absen saya'}</h2>
      <p className="redup">{tanggal}</p>
      {galat && <p role="alert">{galat}</p>}
      <ul>
        {tampil.map(s => {
          const status = data.find(c => c.siswaId === s.id)?.status;
          return (
            <li key={s.id}>
              <strong>{s.nama}</strong> <span className="redup">{status ?? 'Belum diisi'}</span>
              {guru && (
                <div className="pilih">
                  {PILIHAN.map(p => (
                    <button key={p} aria-pressed={status === p} onClick={async () => {
                      await repo.simpan({ siswaId: s.id, tanggal, status: p, sumber: 'guru', waktu: Date.now() });
                      await muat();
                    }}>{p}</button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
