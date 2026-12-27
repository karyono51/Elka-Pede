export type Peran = 'admin' | 'guru' | 'siswa';
export type Sekolah = 'MEDINA' | 'DF';
export interface Akun { id: string; nama: string; peran: Peran; sekolah: Sekolah; rombel?: string }
