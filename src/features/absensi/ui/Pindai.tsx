import { useEffect, useRef, useState } from 'react';
import jsQR from 'jsqr';

function baca(sumber: CanvasImageSource, lebar: number, tinggi: number): string | null {
  const skala = Math.min(1, 1000 / Math.max(lebar, tinggi));
  const k = document.createElement('canvas');
  k.width = Math.round(lebar * skala); k.height = Math.round(tinggi * skala);
  const x = k.getContext('2d', { willReadFrequently: true });
  if (!x || !k.width) return null;
  x.drawImage(sumber, 0, 0, k.width, k.height);
  return jsQR(x.getImageData(0, 0, k.width, k.height).data, k.width, k.height)?.data ?? null;
}

export function Pindai({ onHasil }: { onHasil: (teks: string | null) => void }) {
  const [kamera, setKamera] = useState(false);
  const [galat, setGalat] = useState('');
  const video = useRef<HTMLVideoElement>(null);
  const hasil = useRef(onHasil);
  hasil.current = onHasil;

  useEffect(() => {
    if (!kamera) return;
    let aliran: MediaStream | undefined, jeda = 0, selesai = false, terakhir = '';
    const putar = () => {
      const v = video.current;
      if (selesai || !v) return;
      const t = baca(v, v.videoWidth, v.videoHeight);
      if (t && t !== terakhir) { terakhir = t; hasil.current(t); }
      jeda = window.setTimeout(putar, 300);
    };
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(async s => {
      if (selesai) { s.getTracks().forEach(t => t.stop()); return; }
      aliran = s;
      if (video.current) { video.current.srcObject = s; await video.current.play(); putar(); }
    }).catch(() => { setGalat('Kamera tidak bisa dibuka. Izinkan kamera, atau pakai Scan dari galeri.'); setKamera(false); });
    return () => { selesai = true; clearTimeout(jeda); aliran?.getTracks().forEach(t => t.stop()); };
  }, [kamera]);

  const galeri = async (berkas: File[]) => {
    for (const f of berkas) {
      try {
        const g = await createImageBitmap(f);
        hasil.current(baca(g, g.width, g.height));
      } catch { hasil.current(null); }
    }
  };

  return (
    <div>
      {kamera && <video ref={video} className="kamera" muted playsInline />}
      {galat && <p role="alert">{galat}</p>}
      <div className="massal">
        <button onClick={() => { setGalat(''); setKamera(!kamera); }}>{kamera ? 'Tutup kamera' : 'Scan kamera'}</button>
        <label className="tombol">Scan dari galeri
          <input type="file" accept="image/*" multiple hidden onChange={e => { void galeri(Array.from(e.target.files ?? [])); e.target.value = ''; }} />
        </label>
      </div>
    </div>
  );
}
