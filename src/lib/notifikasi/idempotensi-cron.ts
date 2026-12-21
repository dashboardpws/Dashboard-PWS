import { createHash } from 'node:crypto'

// Vercel Cron berjalan di UTC; paksa WIB agar cron dini hari UTC tidak salah tanggal.
export function tanggalWib(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now)
}

export function kunciIdempotensi(
  hari: string,
  warningIds: readonly string[],
): string {
  const isi = [...warningIds].sort().join('\n')
  const sidik = createHash('sha256').update(isi).digest('hex').slice(0, 32)
  return `${hari}:${sidik}`
}
