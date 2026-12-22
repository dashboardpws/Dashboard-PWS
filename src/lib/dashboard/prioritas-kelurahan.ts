import { normalisasiWilayah, pctOf } from '@/lib/utils'
import type { BarisPrioritas } from '@/lib/prioritas/prioritas'
import { kunjunganLebihBaru } from './warning'

export interface WargaKelurahan {
  nik: string
  nama: string
  kelurahan: string
  ref: string
  /** Nama kepala keluarga; kosong berarti warga diperlakukan sebagai KK sendiri. */
  namaKk?: string
}

export interface KunjunganPrioritas {
  surveyId?: string | null
  nik?: string | null
  tanggal?: string | null
  waktuSimpan?: string | null
  anggota?: unknown
  penilaian?: unknown
  penilaianByNik?: unknown
}

export interface AnggotaKkRingkas {
  nama: string
  ref: string
  kepala: boolean
  /** NIK opsional untuk mendukung pencarian berdasarkan NIK di Kelurahan View. */
  nik?: string
}

export interface WargaPrioritasRingkas {
  nama: string
  ref: string
  kelurahan: string
  tanggal: string
  /** ID kunjungan (surveys.id) tempat prioritas terakhir tercatat, untuk membuka formulir. */
  surveyId?: string
  /** Waktu simpan untuk tie-breaking kunjungan di tanggal yang sama. */
  waktuSimpan?: string
  /** Nama KK untuk mengelompokkan warga per rumah tangga di laporan. */
  namaKk: string
  /** Kunci rumah tangga dari server; UI tidak boleh membangun ulang kunci ini. */
  kunciKk: string
}

/**
 * Satu rumah tangga dalam satu baris prioritas.
 * Anggota dikirim sekali per KK per prioritas, bukan disematkan ke setiap
 * warga, agar payload tidak membengkak O(warga × prioritas × anggota).
 */
export interface KelompokKkPrioritas {
  kunci: string
  namaKk: string
  kelurahan: string
  /** ID & tanggal kunjungan terbaru pada KK ini untuk prioritas terkait. */
  surveyId?: string
  tanggal?: string
  waktuSimpan?: string
  /** Seluruh anggota KK, kepala keluarga lebih dulu. */
  anggota: AnggotaKkRingkas[]
}

export interface BarisPrioritasKelurahan {
  kode: string
  nama: string
  aktif: boolean
  /** True bila kode terdaftar di master `prioritas_program` sehingga statusnya dapat diubah. */
  terdaftar: boolean
  jumlah: number
  pct: number
  warga: WargaPrioritasRingkas[]
  wargaLainnya: number
  /** Rumah tangga yang memiliki prioritas ini, untuk dropdown bertingkat di /laporan. */
  kelompokKk: KelompokKkPrioritas[]
}

export interface PrioritasKelurahan {
  kelurahan: string
  total: number
  dikunjungi: number
  belumDikunjungi: number
  denganPrioritas: number
  tanpaPrioritas: number
  prioritas: BarisPrioritasKelurahan[]
}

export const BATAS_WARGA_PRIORITAS = 5

function teks(v: unknown): string {
  return typeof v === 'string' ? v.trim() : ''
}

function rekaman(v: unknown): Record<string, unknown> | null {
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : null
}

function larik(v: unknown): unknown[] {
  return Array.isArray(v) ? v : []
}

function bacaPrioritas(v: unknown): string[] {
  return larik(v)
    .map(teks)
    .filter((kode) => kode.length > 0)
}

function tambahPrioritas(
  map: Map<string, string[]>,
  nik: string,
  kode: string[],
): void {
  if (!nik) return
  const sekarang = map.get(nik) ?? []
  map.set(nik, [...new Set([...sekarang, ...kode])])
}

function prioritasPerNik(k: KunjunganPrioritas): Map<string, string[]> {
  const hasil = new Map<string, string[]>()
  const anggota = larik(k.anggota).flatMap((raw) => {
    const row = rekaman(raw)
    return row ? [row] : []
  })
  const nikById = new Map<string, string>()
  for (const a of anggota) {
    const id = teks(a.id)
    const nik = teks(a.nik)
    if (id && nik) nikById.set(id, nik)
  }

  const penilaian = larik(k.penilaian).flatMap((raw) => {
    const row = rekaman(raw)
    return row ? [row] : []
  })
  for (const p of penilaian) {
    const nik = nikById.get(teks(p.anggotaId))
    if (!nik) continue
    // Tetap catat meski kosong agar kunjungan terbaru menimpa prioritas lama.
    tambahPrioritas(hasil, nik, bacaPrioritas(p.prioritas))
  }

  // Fallback ke `k.nik` hanya aman bila tidak ada anggota lain ber-NIK berbeda yang bisa tertukar.
  const nikKk = teks(k.nik)
  const satuAnggota = anggota.length === 1 ? (anggota[0] ?? null) : null
  const bolehFallback =
    !!nikKk &&
    (anggota.length === 0 ||
      (satuAnggota !== null &&
        (!teks(satuAnggota.nik) || teks(satuAnggota.nik) === nikKk)))
  if (hasil.size === 0 && bolehFallback && penilaian.length > 0) {
    const semua = penilaian.flatMap((p) => bacaPrioritas(p.prioritas))
    tambahPrioritas(hasil, nikKk, semua)
  }

  const legacy = rekaman(k.penilaianByNik)
  if (legacy) {
    for (const [kunci, nilai] of Object.entries(legacy)) {
      const nik = kunci.startsWith('nik:') ? kunci.slice(4) : kunci
      if (!nik || hasil.has(nik)) continue
      const baris = larik(nilai).flatMap((raw) => {
        const row = rekaman(raw)
        return row ? [row] : []
      })
      const kode = baris.length
        ? baris.flatMap((row) => bacaPrioritas(row.prioritas))
        : bacaPrioritas(nilai)
      tambahPrioritas(hasil, nik, kode)
    }
  }

  return hasil
}

interface PrioritasTerbaru {
  surveyId: string
  tanggal: string
  waktuSimpan: string
  prioritas: string[]
}

function prioritasTerbaru(
  kunjungan: readonly KunjunganPrioritas[],
): Map<string, PrioritasTerbaru> {
  const terbaru = new Map<string, PrioritasTerbaru>()
  for (const k of kunjungan) {
    const surveyId = teks(k.surveyId)
    const waktuSimpan = teks(k.waktuSimpan)
    const tanggal = teks(k.tanggal) || waktuSimpan.slice(0, 10)
    for (const [nik, prioritas] of prioritasPerNik(k)) {
      const sekarang = terbaru.get(nik)
      if (
        !sekarang ||
        kunjunganLebihBaru(
          { tanggal, waktuSimpan },
          { tanggal: sekarang.tanggal, waktuSimpan: sekarang.waktuSimpan },
        )
      ) {
        terbaru.set(nik, { surveyId, tanggal, waktuSimpan, prioritas })
      }
    }
  }
  return terbaru
}

interface KelurahanAgg {
  kelurahan: string
  total: number
  dikunjungi: number
  belumDikunjungi: number
  denganPrioritas: number
  tanpaPrioritas: number
  wargaPerKode: Map<string, WargaPrioritasRingkas[]>
}

function urutkanKelompokKk(
  a: KelompokKkPrioritas,
  b: KelompokKkPrioritas,
): number {
  const tglA = a.tanggal ?? ''
  const tglB = b.tanggal ?? ''
  if (tglA !== tglB) return tglB.localeCompare(tglA)
  return a.namaKk.localeCompare(b.namaKk, 'id-ID')
}

function buatBarisPrioritas({
  kode,
  nama,
  aktif,
  terdaftar,
  daftar,
  total,
  batasWarga,
  petaAnggota,
}: {
  kode: string
  nama: string
  aktif: boolean
  terdaftar: boolean
  daftar: WargaPrioritasRingkas[]
  total: number
  batasWarga: number
  petaAnggota: ReadonlyMap<string, AnggotaKkRingkas[]>
}): BarisPrioritasKelurahan {
  const warga = daftar.slice(0, batasWarga)
  // Kelompok KK dibangun dari warga yang benar-benar disertakan pada baris
  // ini, sekali per rumah tangga, agar anggota tidak terduplikasi per warga.
  const perKunci = new Map<string, KelompokKkPrioritas>()
  for (const w of warga) {
    const ada = perKunci.get(w.kunciKk)
    if (!ada) {
      perKunci.set(w.kunciKk, {
        kunci: w.kunciKk,
        namaKk: w.namaKk,
        kelurahan: w.kelurahan,
        surveyId: w.surveyId,
        tanggal: w.tanggal || undefined,
        waktuSimpan: w.waktuSimpan || undefined,
        anggota: petaAnggota.get(w.kunciKk) ?? [],
      })
    } else if (
      w.surveyId &&
      (!ada.surveyId ||
        kunjunganLebihBaru(
          { tanggal: w.tanggal, waktuSimpan: w.waktuSimpan ?? '' },
          { tanggal: ada.tanggal ?? '', waktuSimpan: ada.waktuSimpan ?? '' },
        ))
    ) {
      ada.surveyId = w.surveyId
      ada.tanggal = w.tanggal || ada.tanggal
      ada.waktuSimpan = w.waktuSimpan || ada.waktuSimpan
    }
  }
  return {
    kode,
    nama,
    aktif,
    terdaftar,
    jumlah: daftar.length,
    pct: pctOf(daftar.length, total),
    warga,
    wargaLainnya: Math.max(0, daftar.length - warga.length),
    kelompokKk: [...perKunci.values()].sort(urutkanKelompokKk),
  }
}

function normalisasiKunci(nilai: string): string {
  return nilai.trim().toLocaleLowerCase('id-ID')
}

/**
 * Kunci rumah tangga: nama KK dalam kelurahan yang sama.
 * Alamat tidak dipakai karena tidak konsisten antarbaris data warga
 * (pola yang sama dengan `queryAnggotaKeluarga` di sisi server).
 * Warga tanpa nama KK menjadi KK-nya sendiri agar tetap bisa ditampilkan.
 */
function kunciKk(w: WargaKelurahan): string {
  const namaKk = w.namaKk?.trim() ?? ''
  // Samakan dengan kelurahan efektif pada agregasi di bawah (`''` → label
  // tidak diketahui) agar satu KK tidak terpecah hanya karena kelurahan kosong.
  const kelurahan = w.kelurahan.trim() || 'Tidak diketahui'
  return namaKk
    ? `kk:${normalisasiWilayah(kelurahan)}:${normalisasiKunci(namaKk)}`
    : `diri:${w.nik}`
}

function namaKkWarga(w: WargaKelurahan): string {
  return w.namaKk?.trim() || w.nama
}

function petaAnggotaKk(
  warga: readonly WargaKelurahan[],
): Map<string, AnggotaKkRingkas[]> {
  const perKk = new Map<string, AnggotaKkRingkas[]>()
  for (const w of warga) {
    const kunci = kunciKk(w)
    const daftar = perKk.get(kunci) ?? []
    // Satu orang bisa muncul lebih dari sekali bila sumber datanya duplikat.
    if (!daftar.some((a) => a.ref === w.ref)) {
      const namaKk = namaKkWarga(w)
      daftar.push({
        nama: w.nama,
        ref: w.ref,
        kepala:
          !!w.namaKk?.trim() &&
          normalisasiKunci(w.nama) === normalisasiKunci(namaKk),
        nik: w.nik,
      })
    }
    perKk.set(kunci, daftar)
  }
  for (const daftar of perKk.values()) {
    // Kepala KK tampil pertama, anggota lain urut nama agar mudah dipindai kader.
    daftar.sort(
      (a, b) =>
        Number(b.kepala) - Number(a.kepala) ||
        a.nama.localeCompare(b.nama, 'id-ID'),
    )
  }
  return perKk
}

export interface HitungPrioritasInput {
  warga: readonly WargaKelurahan[]
  dikunjungi: ReadonlySet<string> | readonly string[]
  kunjungan: readonly KunjunganPrioritas[]
  daftarPrioritas: readonly BarisPrioritas[]
  /** Populasi sasaran per kelurahan (mis. dari warga_sasaran_import) agar total & belumDikunjungi cocok dengan kartu cakupan. */
  populasiKelurahan?: ReadonlyArray<{ name: string; total: number }>
  batasWarga?: number
}

export function hitungPrioritasKelurahan({
  warga,
  dikunjungi,
  kunjungan,
  daftarPrioritas,
  populasiKelurahan,
  batasWarga = BATAS_WARGA_PRIORITAS,
}: HitungPrioritasInput): PrioritasKelurahan[] {
  const visited =
    dikunjungi instanceof Set ? dikunjungi : new Set<string>(dikunjungi)
  const terbaru = prioritasTerbaru(kunjungan)
  // Anggota KK diambil dari daftar warga yang sama agar daftar prioritas
  // di /laporan bisa membuka rumah tangga utuh, bukan hanya warganya yang berprioritas.
  const anggotaKkPerKunci = petaAnggotaKk(warga)
  const perKelurahan = new Map<string, KelurahanAgg>()
  const targetPopulasiPerKunci = new Map<string, number>()

  if (populasiKelurahan) {
    for (const pop of populasiKelurahan) {
      const nama = pop.name.trim()
      if (!nama) continue
      const kunci = normalisasiWilayah(nama)
      targetPopulasiPerKunci.set(
        kunci,
        (targetPopulasiPerKunci.get(kunci) ?? 0) + pop.total,
      )
      if (!perKelurahan.has(kunci)) {
        perKelurahan.set(kunci, {
          kelurahan: nama,
          total: 0,
          dikunjungi: 0,
          belumDikunjungi: 0,
          denganPrioritas: 0,
          tanpaPrioritas: 0,
          wargaPerKode: new Map(),
        })
      }
    }
  }

  for (const w of warga) {
    const kelurahan = w.kelurahan.trim() || 'Tidak diketahui'
    const kunci = normalisasiWilayah(kelurahan)
    let agg = perKelurahan.get(kunci)
    if (!agg) {
      agg = {
        kelurahan,
        total: 0,
        dikunjungi: 0,
        belumDikunjungi: 0,
        denganPrioritas: 0,
        tanpaPrioritas: 0,
        wargaPerKode: new Map(),
      }
      perKelurahan.set(kunci, agg)
    }

    agg.total += 1
    if (!visited.has(w.nik)) {
      agg.belumDikunjungi += 1
      continue
    }

    agg.dikunjungi += 1
    const catatan = terbaru.get(w.nik)
    const kode = catatan?.prioritas ?? []
    if (kode.length === 0) {
      agg.tanpaPrioritas += 1
      continue
    }

    agg.denganPrioritas += 1
    for (const k of kode) {
      const daftar = agg.wargaPerKode.get(k) ?? []
      daftar.push({
        nama: w.nama,
        ref: w.ref,
        kelurahan: agg.kelurahan,
        tanggal: catatan?.tanggal ?? '',
        ...(catatan?.surveyId ? { surveyId: catatan.surveyId } : {}),
        ...(catatan?.waktuSimpan ? { waktuSimpan: catatan.waktuSimpan } : {}),
        namaKk: namaKkWarga(w),
        kunciKk: kunciKk(w),
      })
      agg.wargaPerKode.set(k, daftar)
    }
  }

  // Selaraskan total & belumDikunjungi dengan populasi sasaran bila tersedia.
  for (const [kunci, agg] of perKelurahan) {
    const targetPop = targetPopulasiPerKunci.get(kunci)
    if (targetPop !== undefined) {
      agg.total = Math.max(targetPop, agg.total, agg.dikunjungi)
      agg.belumDikunjungi = Math.max(0, agg.total - agg.dikunjungi)
    }
  }

  const master = new Map(daftarPrioritas.map((item) => [item.kode, item]))
  const urutMaster = [...daftarPrioritas].sort(
    (a, b) => a.urutan - b.urutan || a.id - b.id,
  )

  return [...perKelurahan.values()]
    .sort((a, b) => a.kelurahan.localeCompare(b.kelurahan, 'id-ID'))
    .map((agg) => {
      const prioritas: BarisPrioritasKelurahan[] = []
      for (const item of urutMaster) {
        const daftar = agg.wargaPerKode.get(item.kode) ?? []
        // Prioritas nonaktif tetap dikirim meski belum ada warganya agar user bisa menyalakannya langsung.
        prioritas.push(
          buatBarisPrioritas({
            kode: item.kode,
            nama: item.nama,
            aktif: item.aktif,
            terdaftar: true,
            daftar,
            total: agg.total,
            batasWarga,
            petaAnggota: anggotaKkPerKunci,
          }),
        )
      }
      const kodeLain = [...agg.wargaPerKode.keys()]
        .filter((kode) => !master.has(kode))
        .sort((a, b) => a.localeCompare(b, 'id-ID'))
      for (const kode of kodeLain) {
        prioritas.push(
          buatBarisPrioritas({
            kode,
            nama: kode,
            aktif: false,
            terdaftar: false,
            daftar: agg.wargaPerKode.get(kode) ?? [],
            total: agg.total,
            batasWarga,
            petaAnggota: anggotaKkPerKunci,
          }),
        )
      }

      return {
        kelurahan: agg.kelurahan,
        total: agg.total,
        dikunjungi: agg.dikunjungi,
        belumDikunjungi: agg.belumDikunjungi,
        denganPrioritas: agg.denganPrioritas,
        tanpaPrioritas: agg.tanpaPrioritas,
        prioritas,
      }
    })
}

/**
 * Data loader lama (mis. cache router browser saat HMR/deploy berganti bentuk)
 * bisa belum memuat `kelompokKk`; perlakukan sebagai belum ada kelompok
 * daripada gagal render seluruh halaman.
 */
export function kelompokKkAman(
  baris: BarisPrioritasKelurahan,
): KelompokKkPrioritas[] {
  const kelompok: unknown = baris.kelompokKk
  return Array.isArray(kelompok) ? (kelompok as KelompokKkPrioritas[]) : []
}

function urutkanWargaPrioritas(
  a: WargaPrioritasRingkas,
  b: WargaPrioritasRingkas,
): number {
  // Tanggal kunjungan terbaru tampil lebih dulu agar kader melihat kasus paling mutakhir.
  if (a.tanggal !== b.tanggal) return b.tanggal.localeCompare(a.tanggal)
  return a.nama.localeCompare(b.nama, 'id-ID')
}

export function gabungPrioritasKelurahan(
  daftar: readonly PrioritasKelurahan[],
  filterKelurahan = 'all',
): PrioritasKelurahan {
  const target = filterKelurahan.trim()
  const semua = !target || target === 'all'
  const kunciTarget = semua ? '' : normalisasiWilayah(target)
  const daftarCocok = semua
    ? daftar
    : daftar.filter(
        (item) => normalisasiWilayah(item.kelurahan) === kunciTarget,
      )

  if (!semua && daftarCocok.length === 0) {
    // Kelurahan belum punya warga terdata: tetap tampilkan struktur prioritas
    // yang ada agar UI menampilkan 0 warga secara konsisten.
    const metaPerKode = new Map<
      string,
      { nama: string; aktif: boolean; terdaftar: boolean }
    >()
    for (const item of daftar) {
      for (const baris of item.prioritas) {
        if (!metaPerKode.has(baris.kode)) {
          metaPerKode.set(baris.kode, {
            nama: baris.nama,
            aktif: baris.aktif,
            terdaftar: baris.terdaftar,
          })
        }
      }
    }
    return {
      kelurahan: target,
      total: 0,
      dikunjungi: 0,
      belumDikunjungi: 0,
      denganPrioritas: 0,
      tanpaPrioritas: 0,
      prioritas: [...metaPerKode.entries()].map(([kode, meta]) => ({
        kode,
        nama: meta.nama,
        aktif: meta.aktif,
        terdaftar: meta.terdaftar,
        jumlah: 0,
        pct: 0,
        warga: [],
        wargaLainnya: 0,
        kelompokKk: [],
      })),
    }
  }

  if (!semua && daftarCocok.length === 1) {
    const cocok = daftarCocok[0]!
    return {
      ...cocok,
      prioritas: cocok.prioritas.map((baris) => ({
        ...baris,
        warga: [...baris.warga].sort(urutkanWargaPrioritas),
        kelompokKk: [...kelompokKkAman(baris)].sort(urutkanKelompokKk),
      })),
    }
  }

  let total = 0
  let dikunjungi = 0
  let belumDikunjungi = 0
  let denganPrioritas = 0
  let tanpaPrioritas = 0

  const perKode = new Map<
    string,
    {
      nama: string
      aktif: boolean
      terdaftar: boolean
      jumlah: number
      warga: WargaPrioritasRingkas[]
      kelompokKk: KelompokKkPrioritas[]
    }
  >()

  for (const item of daftarCocok) {
    total += item.total
    dikunjungi += item.dikunjungi
    belumDikunjungi += item.belumDikunjungi
    denganPrioritas += item.denganPrioritas
    tanpaPrioritas += item.tanpaPrioritas

    for (const baris of item.prioritas) {
      const ada = perKode.get(baris.kode)
      if (!ada) {
        perKode.set(baris.kode, {
          nama: baris.nama,
          aktif: baris.aktif,
          terdaftar: baris.terdaftar,
          jumlah: baris.jumlah,
          warga: [...baris.warga],
          kelompokKk: [...kelompokKkAman(baris)],
        })
      } else {
        ada.aktif = ada.aktif || baris.aktif
        ada.terdaftar = ada.terdaftar || baris.terdaftar
        ada.jumlah += baris.jumlah
        ada.warga.push(...baris.warga)
        // Kunci KK memuat kelurahan ternormalisasi, jadi deduplikasi mencegah duplikat bila ada dua bucket ejaan berbeda.
        const kunciAda = new Set(ada.kelompokKk.map((k) => k.kunci))
        for (const kelompok of kelompokKkAman(baris)) {
          if (!kunciAda.has(kelompok.kunci)) ada.kelompokKk.push(kelompok)
        }
      }
    }
  }

  const prioritas: BarisPrioritasKelurahan[] = [...perKode.entries()].map(
    ([kode, agg]) => {
      const warga = [...agg.warga].sort(urutkanWargaPrioritas)
      return {
        kode,
        nama: agg.nama,
        aktif: agg.aktif,
        terdaftar: agg.terdaftar,
        jumlah: agg.jumlah,
        pct: pctOf(agg.jumlah, total),
        warga,
        wargaLainnya: Math.max(0, agg.jumlah - warga.length),
        kelompokKk: [...agg.kelompokKk].sort(urutkanKelompokKk),
      }
    },
  )

  return {
    kelurahan: semua
      ? 'Semua kelurahan'
      : (daftarCocok[0]?.kelurahan ?? target),
    total,
    dikunjungi,
    belumDikunjungi,
    denganPrioritas,
    tanpaPrioritas,
    prioritas,
  }
}

export function filterKelompokKk(
  kelompok: readonly KelompokKkPrioritas[],
  cari: string,
): KelompokKkPrioritas[] {
  const kueri = cari.trim().toLocaleLowerCase('id-ID')
  if (!kueri) return [...kelompok]
  return kelompok.filter(
    (k) =>
      k.namaKk.toLocaleLowerCase('id-ID').includes(kueri) ||
      k.anggota.some(
        (a) =>
          a.nama.toLocaleLowerCase('id-ID').includes(kueri) ||
          (a.nik ?? '').includes(kueri),
      ),
  )
}
