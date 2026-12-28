export interface AnggotaRingkas {
  nama: string
  nik: string
  tglLahir: string
  jk: string
  hubKK: string
  hadir: boolean
}

function teks(nilai: unknown): string {
  return typeof nilai === 'string' ? nilai.trim() : ''
}

function daftarAnggota(payload: unknown): unknown[] {
  if (!payload || typeof payload !== 'object') return []
  const rec = payload as Record<string, unknown>
  if (Array.isArray(rec.anggota)) return rec.anggota
  if (Array.isArray(rec.anggotaKeluarga)) return rec.anggotaKeluarga
  return []
}

// Buang baris kosong yang tersimpan saat kader menekan "+ Tambah anggota" tanpa mengisinya.
export function ringkasAnggota(payload: unknown): AnggotaRingkas[] {
  return daftarAnggota(payload).flatMap((baris) => {
    if (!baris || typeof baris !== 'object') return []
    const b = baris as Record<string, unknown>
    const anggota: AnggotaRingkas = {
      nama: teks(b.nama),
      nik: teks(b.nik),
      tglLahir: teks(b.tglLahir),
      jk: teks(b.jk),
      hubKK: teks(b.hubKK),
      hadir: b.hadir === true,
    }
    return Object.values(anggota).some((v) => typeof v === 'string' && v !== '')
      ? [anggota]
      : []
  })
}
