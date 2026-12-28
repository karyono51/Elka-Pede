import { useCallback, useEffect, useState } from 'react';
import type { Akun } from '../../../entities/akun';
import { gabung, type Catatan, type Status } from '../domain/rekap';
import type { RepoAbsensi } from '../data/repo';
import { bulanan } from '../domain/bulanan';
import { eksporExcel } from '../data/excel';
import { uraiBarcode } from '../domain/barcode';
import { Pindai } from './Pindai';

const PILIHAN: Status[] = ['Hadir', 'Sakit', 'Izin', 'Alpa'];
const SARING = ['Semua', ...PILIHAN, 'Belum'] as const;
const GAGAL = 'Gagal disimpan. Periksa internet dan izin akun, lalu coba lagi.';
const hari = (d: Date) => d.toLocaleDateString('en-CA');

export function Absensi({ akun, repo }: { akun: Akun; repo: RepoAbsensi }) {
  const guru = akun.peran !== 'siswa';
  const [tab, setTab] = useState<'Isi absen' | 'Rekap' | 'Selfie'>(guru ? 'Isi absen' : 'Rekap');
  const [tanggal, setTanggal] = useState(hari(new Date()));
  const [jenis, setJenis] = useState<'h' | 'p'>('h');
  const [saring, setSaring] = useState<(typeof SARING)[number]>('Semua');
  const [semuaSiswa, setSiswa] = useState<Akun[]>([]);
  const [rombel, setRombel] = useState('');
  const baca = !!repo.bacaSaja;
  const [data, setData] = useState<Catatan[]>([]);
  const [galat, setGalat] = useState('');
  const [pesan, setPesan] = useState('');
  const [sibuk, setSibuk] = useState(false);

  const muat = useCallback(async () => {
    try {
      setSiswa(await repo.siswa(akun.sekolah));
      setData(gabung(await repo.catatan(tanggal.slice(0, 7))));
    } catch { setGalat('Data tidak terbaca. Periksa internet, lalu buka lagi.'); }
  }, [akun.sekolah, repo, tanggal]);
  useEffect(() => { void muat(); }, [muat]);

  const daftarRombel = [...new Set(semuaSiswa.map(s => s.rombel ?? 'Tanpa kelas'))].sort();
  const dipilih = rombel || daftarRombel[0] || '';
  const siswa = semuaSiswa.filter(s => (s.rombel ?? 'Tanpa kelas') === dipilih);
  const sejenis = data.filter(c => (c.jenis ?? 'h') === jenis);
  const catatan = (id: string) => sejenis.find(c => c.siswaId === id && c.tanggal === tanggal);
  const status = (id: string) => catatan(id)?.status;
  const jumlah = (f: (typeof SARING)[number]) => siswa.filter(s => f === 'Semua' || (status(s.id) ?? 'Belum') === f).length;
  const belum = siswa.filter(s => !status(s.id));
  const rk = bulanan(siswa.map(s => s.id), sejenis);
  const isi = async (daftar: Akun[], st: Status) => {
    setGalat(''); setSibuk(true);
    try {
      for (const s of daftar) await repo.simpan({ siswaId: s.id, tanggal, jenis, status: st, sumber: 'guru', waktu: Date.now() });
    } catch { setGalat(GAGAL); }
    await muat();
    setSibuk(false);
  };
  const pindai = async (teks: string | null) => {
    const s = siswa.find(x => x.id === (teks && uraiBarcode(teks)));
    if (!s) { setPesan(teks ? 'Barcode bukan kartu siswa rombel ini.' : 'Barcode tidak terbaca di foto itu.'); return; }
    try {
      await repo.simpan({ siswaId: s.id, tanggal, jenis, status: 'Hadir', sumber: 'scan', waktu: Date.now() });
      setPesan(`${s.nama} hadir.`);
    } catch { setPesan(GAGAL); }
    await muat();
  };
  const simpanKet = async (id: string, ket: string) => {
    const c = catatan(id);
    if (!c || ket === (c.ket ?? '')) return;
    try { await repo.simpan({ ...c, ket, waktu: c.waktu + 1 }); } catch { setGalat(GAGAL); } // jam dan asal isian tidak berubah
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
            <select aria-label="Rombel" value={dipilih} onChange={e => setRombel(e.target.value)}>{daftarRombel.map(r => <option key={r}>{r}</option>)}</select>
            {(['h', 'p'] as const).map(j => <button key={j} aria-pressed={jenis === j} onClick={() => setJenis(j)}>{j === 'h' ? 'Kehadiran' : 'Praktik'}</button>)}
          </div>
          {tab === 'Isi absen' ? (
            <>
              <div className="tgl">
                <button aria-label="Hari sebelumnya" onClick={() => geser(-1)}>‹</button>
                <input type="date" aria-label="Pilih tanggal" value={tanggal} onChange={e => e.target.value && setTanggal(e.target.value)} />
                <button aria-label="Hari berikutnya" onClick={() => geser(1)}>›</button>
              </div>
              {baca ? <p className="redup">Data asli, hanya lihat. Isi absen tetap di aplikasi lama.</p> : <Pindai onHasil={t => void pindai(t)} />}
              {pesan && <p role="status">{pesan}</p>}
              <div className="saring">
                {SARING.map(f => <button key={f} aria-pressed={saring === f} onClick={() => setSaring(f)}><b>{jumlah(f)}</b>{f}</button>)}
              </div>
              <ul>
                {siswa.map((s, i) => (saring === 'Semua' || (status(s.id) ?? 'Belum') === saring) && (
                  <li key={s.id}>
                    <strong>{i + 1}. {s.nama}</strong>
                    <div className="pilih">
                      {PILIHAN.map(p => <button key={p} data-s={p} disabled={baca || sibuk} aria-pressed={status(s.id) === p} onClick={() => void isi([s], p)}>{p}</button>)}
                    </div>
                    {catatan(s.id) && !baca && (
                      <input key={`${tanggal}${jenis}`} className="ket" maxLength={200} aria-label={`Keterangan ${s.nama}`} placeholder="Keterangan (opsional)"
                        defaultValue={catatan(s.id)?.ket ?? ''} onBlur={e => void simpanKet(s.id, e.target.value.trim())} />
                    )}
                  </li>
                ))}
              </ul>
              {!baca && belum.length > 0 && (
                <div className="massal">
                  <button disabled={sibuk} onClick={() => void isi(belum, 'Hadir')}>Sisanya Hadir ({belum.length})</button>
                  <button disabled={sibuk} onClick={() => void isi(belum, 'Alpa')}>Sisanya Alpa ({belum.length})</button>
                </div>
              )}
              {sibuk && <p role="status">Menyimpan…</p>}
              <p className="redup"><b>{siswa.length - belum.length} / {siswa.length}</b> sudah dicatat</p>
            </>
          ) : (
            <>
              <input className="bulan" type="month" aria-label="Bulan" value={tanggal.slice(0, 7)} onChange={e => e.target.value && setTanggal(`${e.target.value}-01`)} />
              <div className="info">
                <span>{rk.hari.length} {jenis === 'h' ? 'hari' : 'sesi'}, {siswa.length} siswa</span>
                {guru && <button disabled={!rk.hari.length} onClick={() => eksporExcel(siswa, sejenis, jenis === 'h' ? 'Kehadiran' : 'Praktik', tanggal.slice(0, 7), dipilih).catch(() => setGalat('Excel gagal dibuat. Periksa internet, lalu coba lagi.'))}>Ekspor Excel</button>}
              </div>
              <ul>
                {rk.baris.map((b, i) => (guru || b.id === akun.id) && (
                  <li key={b.id}>
                    <div className="baris">
                      <strong>{i + 1}. {siswa[i]?.nama}</strong>
                      <span className="persen" data-baik={b.total > 0 && b.persen >= 75}>{b.total ? `${b.persen}%` : '-'}</span>
                    </div>
                    <p className="redup">H {b.jumlah.Hadir}, S {b.jumlah.Sakit}, I {b.jumlah.Izin}, A {b.jumlah.Alpa} dari {b.total}. Scan {b.scan}, manual {b.manual}, selfie {b.selfie}.</p>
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
