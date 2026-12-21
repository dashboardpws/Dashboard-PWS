export function maskNik(nik: string): string {
  const bersih = nik.trim()
  if (bersih.length < 8) return '*'.repeat(Math.max(bersih.length, 4))
  return `${bersih.slice(0, 4)}****${bersih.slice(-4)}`
}
