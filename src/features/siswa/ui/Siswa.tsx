import { useCallback, useEffect, useState } from 'react';
import { semua, tambah, type Dokumen } from '../../../shared/api/appwrite';
import { uraiTempel } from '../domain/tempel';

export function Siswa() {
  const [daftar, setDaftar] = useState<Dokumen[]>([]);
  const [sekolah, setSekolah] = useState('MEDINA');
  const [teks, setTeks] = useState('');
  const [pesan, setPesan] = useState<string[]>([]);
  const [sibuk, setSibuk] = useState(true);
  const muat = useCallback(async () => {
    try { setDaftar((await semua('akun')).filter(d => d.peran === 'siswa')); }
    catch { setPesan(['Daftar siswa tidak terbaca. Periksa internet.']); }
    finally { setSibuk(false); }
  }, []);
  useEffect(() => { void muat(); }, [muat]);

  const milik = daftar.filter(d => d.sekolah === sekolah).sort((a, b) => String(a.nama).localeCompare(String(b.nama), 'id'));
  const simpan = async () => {
    const { baru, salah } = uraiTempel(teks, milik.map(d => String(d.nama)));
    if (salah.length || !baru.length) { setPesan(salah.length ? salah : ['Belum ada nama untuk disimpan.']); return; }
    setSibuk(true);
    let n = 0;
    try {
      for (const s of baru) { await tambah('akun', { ...s, username: s.email.split('@')[0] ?? '', sekolah, peran: 'siswa', aktif: true }); n++; }
      setTeks(''); setPesan([`${n} siswa tersimpan.`]);
    } catch { setPesan([`${n} dari ${baru.length} tersimpan. Sisanya gagal; periksa izin atau internet, lalu simpan lagi.`]); }
    await muat();
  };

  return (
    <section>
      <div className="atas">
        <select aria-label="Sekolah" value={sekolah} onChange={e => setSekolah(e.target.value)}>
          <option value="MEDINA">SMKS Medina</option><option value="DF">Darul Fatwa</option>
        </select>
      </div>
      <p className="redup">Satu siswa per baris: nama; kelas; email (boleh kosong). Bisa ditempel dari Excel.</p>
      <textarea rows={5} value={teks} onChange={e => setTeks(e.target.value)} placeholder={'Nama Siswa; X\nNama Lain; XI; nama@sekolah.id'} aria-label="Daftar siswa baru" />
      <button className="utama" disabled={sibuk || !teks.trim()} onClick={() => void simpan()}>{sibuk ? 'Memproses…' : 'Simpan siswa'}</button>
      {pesan.map(p => <p key={p} role="status">{p}</p>)}
      <p><b>{milik.length}</b> siswa</p>
      <ul>{milik.map(d => <li key={d.$id}><div className="baris"><strong>{String(d.nama)}</strong><span className="status">Kelas {String(d.kelas)}</span></div></li>)}</ul>
    </section>
  );
}
