import { useCallback, useEffect, useState } from 'react';
import type { Akun } from '../../../entities/akun';
import { gabung, type Catatan, type Status } from '../domain/rekap';
import type { RepoAbsensi } from '../data/repo';
import { bulanan } from '../domain/bulanan';
import { eksporExcel } from '../data/excel';

const PILIHAN: Status[] = ['Hadir', 'Sakit', 'Izin', 'Alpa'];
const SARING = ['Semua', ...PILIHAN, 'Belum'] as const;
const hari = (d: Date) => d.toLocaleDateString('en-CA');

export function Absensi({ akun, repo }: { akun: Akun; repo: RepoAbsensi }) {
  const guru = akun.peran !== 'siswa';
  const [tab, setTab] = useState<'Isi absen' | 'Rekap' | 'Selfie'>(guru ? 'Isi absen' : 'Rekap');
  const [tanggal, setTanggal] = useState(hari(new Date()));
  const [jenis, setJenis] = useState<'h' | 'p'>('h');
  const [saring, setSaring] = useState<(typeof SARING)[number]>('Semua');
  const [siswa, setSiswa] = useState<Akun[]>([]);
  const [data, setData] = useState<Catatan[]>([]);
  const [galat, setGalat] = useState('');

  const muat = useCallback(async () => {
    try {
      setSiswa(await repo.siswa(akun.sekolah));
      setData(gabung(await repo.catatan(tanggal.slice(0, 7))));
    } catch { setGalat('Data tidak terbaca. Periksa internet, lalu buka lagi.'); }
  }, [akun.sekolah, repo, tanggal]);
  useEffect(() => { void muat(); }, [muat]);

  const sejenis = data.filter(c => (c.jenis ?? 'h') === jenis);
  const status = (id: string) => sejenis.find(c => c.siswaId === id && c.tanggal === tanggal)?.status;
  const jumlah = (f: (typeof SARING)[number]) => siswa.filter(s => f === 'Semua' || (status(s.id) ?? 'Belum') === f).length;
  const belum = siswa.filter(s => !status(s.id));
  const rk = bulanan(siswa.map(s => s.id), sejenis);
  const isi = async (daftar: Akun[], st: Status) => {
    for (const s of daftar) await repo.simpan({ siswaId: s.id, tanggal, jenis, status: st, sumber: 'guru', waktu: Date.now() });
    await muat();
  };
  const geser = (n: number) => { const d = new Date(`${tanggal}T12:00`); d.setDate(d.getDate() + n); setTanggal(hari(d)); };

  return (
    <section>
      {guru && (
        <nav className="tab">
          {(['Isi absen', 'Rekap', 'Selfie'] as const).map(t => <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>{t}</button>)}
        </nav>
      )}
      {galat && <p role="alert">{galat}</p>}
      {tab === 'Selfie' ? <p className="redup">Absen selfie belum dipindahkan ke versi ini. Pakai aplikasi lama.</p> : (
        <>
          <div className="atas">
            <select aria-label="Rombel"><option>X TSM 1</option></select>
            {(['h', 'p'] as const).map(j => <button key={j} aria-pressed={jenis === j} onClick={() => setJenis(j)}>{j === 'h' ? 'Kehadiran' : 'Praktik'}</button>)}
          </div>
          {tab === 'Isi absen' ? (
            <>
              <div className="tgl">
                <button aria-label="Hari sebelumnya" onClick={() => geser(-1)}>‹</button>
                <input type="date" aria-label="Pilih tanggal" value={tanggal} onChange={e => e.target.value && setTanggal(e.target.value)} />
                <button aria-label="Hari berikutnya" onClick={() => geser(1)}>›</button>
              </div>
              <div className="saring">
                {SARING.map(f => <button key={f} aria-pressed={saring === f} onClick={() => setSaring(f)}><b>{jumlah(f)}</b>{f}</button>)}
              </div>
              <ul>
                {siswa.map((s, i) => (saring === 'Semua' || (status(s.id) ?? 'Belum') === saring) && (
                  <li key={s.id}>
                    <strong>{i + 1}. {s.nama}</strong>
                    <div className="pilih">
                      {PILIHAN.map(p => <button key={p} data-s={p} aria-pressed={status(s.id) === p} onClick={() => void isi([s], p)}>{p}</button>)}
                    </div>
                  </li>
                ))}
              </ul>
              {belum.length > 0 && (
                <div className="massal">
                  <button onClick={() => void isi(belum, 'Hadir')}>Sisanya Hadir ({belum.length})</button>
                  <button onClick={() => void isi(belum, 'Alpa')}>Sisanya Alpa ({belum.length})</button>
                </div>
              )}
              <p className="redup"><b>{siswa.length - belum.length} / {siswa.length}</b> sudah dicatat</p>
            </>
          ) : (
            <>
              <input className="bulan" type="month" aria-label="Bulan" value={tanggal.slice(0, 7)} onChange={e => e.target.value && setTanggal(`${e.target.value}-01`)} />
              <div className="info">
                <span>{rk.hari.length} {jenis === 'h' ? 'hari' : 'sesi'}, {siswa.length} siswa</span>
                {guru && <button disabled={!rk.hari.length} onClick={() => eksporExcel(siswa, sejenis, jenis === 'h' ? 'Kehadiran' : 'Praktik', tanggal.slice(0, 7)).catch(() => setGalat('Excel gagal dibuat. Periksa internet, lalu coba lagi.'))}>Ekspor Excel</button>}
              </div>
              <ul>
                {rk.baris.map((b, i) => (guru || b.id === akun.id) && (
                  <li key={b.id}>
                    <div className="baris">
                      <strong>{i + 1}. {siswa[i]?.nama}</strong>
                      <span className="persen" data-baik={b.total > 0 && b.persen >= 75}>{b.total ? `${b.persen}%` : '-'}</span>
                    </div>
                    <p className="redup">H {b.jumlah.Hadir}, S {b.jumlah.Sakit}, I {b.jumlah.Izin}, A {b.jumlah.Alpa} dari {b.total}. Manual {b.manual}, selfie {b.selfie}.</p>
                  </li>
                ))}
              </ul>
              {!rk.hari.length && <p className="redup">Belum ada isian pada bulan ini.</p>}
            </>
          )}
        </>
      )}
    </section>
  );
}
