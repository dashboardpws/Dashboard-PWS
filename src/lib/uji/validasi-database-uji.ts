export const NAMA_DB_DIIZINKAN = /(uji|trial|test|staging|dev)/i

export const CATATAN_RESIKO =
  'Pola nama database uji masih longgar: cocok pada substring, jadi nama ' +
  "mengandung 'dev' atau 'staging' pun dianggap aman."

export function pastikanDatabaseUji(konteks = 'skrip ini'): string {
  const url = process.env.DATABASE_URL ?? ''
  if (!url) throw new Error('DATABASE_URL belum diisi.')

  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    throw new Error(
      `DATABASE_URL tidak valid untuk ${konteks}; penjaga database uji menolak URL yang tidak bisa diparse.`,
    )
  }

  const nama = parsed.pathname.replace(/^\//, '')
  const host = parsed.hostname.toLowerCase()
  const lokal = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(host)

  if (!lokal && !NAMA_DB_DIIZINKAN.test(nama)) {
    throw new Error(
      `Database "${nama || 'tidak dikenal'}" bukan database uji. ` +
        `Set DATABASE_URL ke database uji sebelum menjalankan ${konteks}.`,
    )
  }

  console.log(`Database uji: ${nama}`)
  return nama
}
