import { createMiddleware, createServerFn } from '@tanstack/react-start'
import { getCookie } from '@tanstack/react-start/server'
import type { HasilLogin } from '@/lib/auth/login-policy'
import {
  destroySession,
  loginWithEmailPassword,
  touchSession,
} from '@/lib/auth/session.server'
import {
  getKunjunganRumahRecord,
  getKunjunganRumahTemplateRows,
  listKunjunganRumahRecords,
  kunjunganDalamWilayah,
  queryKunjunganPrioritas,
  queryKunjunganRumahDashboardPage,
  queryKunjunganRumahMonthlyStats,
  removeKunjunganRumahRecord,
  saveKunjunganRumahRecord,
  updateKunjunganRumahRecord,
} from '@/lib/server/kunjungan-rumah.server'
import { muatAturanForm } from '@/lib/server/form-builder/runtime-extend.server'
import {
  querySurveyors,
  listFasKes,
  listKaderAktif,
  listPengguna,
  listPetugasOpsi,
  simpanPengguna,
  setPenggunaAktif,
  wilayahUntukPengguna,
} from '@/lib/server/petugas/user-registry.server'
import {
  queryAnggotaKeluarga,
  queryRiwayatKsUntukWarga,
  querySasaranByRef,
  querySasaranListPaged,
  querySasaranWarga,
  querySurveyStatsByNik,
  queryRiwayatKRTerbaru,
  queryWargaSudahDiperiksa,
  queryWargaImportUntukCakupan,
  queryRiwayatKsUntukNik,
  ringkasPemeriksaanSasaran,
  pastikanNIKDalamWilayah,
} from '@/lib/server/sasaran.server'
import { getMemberKey } from '@/lib/kunjungan-rumah/penilaian-riwayat'
import {
  queryAnggotaSubmit,
  queryFormAdaSubmit,
  queryJawabanSubmit,
  queryRiwayatSubmit,
  queryRingkasanSubmit,
  querySurveysWithWarga,
  surveyDalamWilayah,
} from '@/lib/server/submit.server'
import type {
  BarisIsianForm,
  BarisJawabanSubmit,
  BarisRiwayatSubmit,
} from '@/lib/server/submit.server'
import type {
  BarisWargaGabungan,
  RiwayatSasaran,
} from '@/lib/server/sasaran.server'
import type { AnggotaRingkas } from '@/lib/laporan/anggota-submit'
import { simpanPushSubscription } from '@/lib/server/notifikasi/push.server'
import type { NotifikasiData } from '@/lib/notifikasi/types'
import { ambilNotifikasiData } from '@/lib/server/notifikasi/data.server'
import { tanggalIsoValid } from '@/lib/utils'
import { kelurahanStatDari } from '@/lib/server/dashboard.server'
import type { KelurahanStat } from '@/lib/server/dashboard.server'
import { hitungPrioritasKelurahan } from '@/lib/dashboard/prioritas-kelurahan'
import type { PrioritasKelurahan } from '@/lib/dashboard/prioritas-kelurahan'
import {
  listKegiatan as listKegiatanV2,
  simpanKegiatan,
} from '@/lib/server/survey/kegiatan.server'
import { signedUrls, unggahFoto } from '@/lib/server/storage.server'
import {
  buatFormBaru,
  daftarVersiForm,
  hapusForm,
  listFormBaru,
  ringkasanHapusForm,
} from '@/lib/server/form-builder/form.server'
import { ambilDefinisiVersi } from '@/lib/server/form-builder/definisi-versi.server'
import { buildFormVersion } from '@/lib/server/form-builder/build.server'
import type {
  BuildFormVersionInput,
  BuildFormVersionResult,
} from '@/components/kelola/builder/types'
import {
  buatDraftBerikutnya,
  hapusDraftVersiForm,
  ringkasanHapusDraftVersiForm,
  terbitkanVersiForm,
} from '@/lib/server/form-builder/form-version.server'
import {
  ambilFormulirUntukIsi,
  daftarFormulirTerisi,
  simpanFormulir as simpanFormulirRuntime,
} from '@/lib/server/survey/form-runtime.server'
import type { SimpanFormulirInput } from '@/lib/server/survey/form-runtime.server'
import { KODE_FORM_BAWAAN } from '@/lib/constants'
import { FORM_BUILDER_AKTIF } from '@/lib/features'
import type { KunjunganRumahDashboardPageInput } from '@/lib/kunjungan-rumah/dashboard'
import {
  listPrioritasProgram as queryPrioritas,
  simpanPrioritasProgram as savePrioritas,
  setPrioritasProgramAktif as togglePrioritas,
} from '@/lib/server/prioritas/prioritas.server'
import {
  hapusFasilitas as deleteFasilitas,
  listFasilitas as queryFasilitas,
  listWilayahKerjaOpsi as queryWilayah,
  simpanFasilitas as saveFasilitas,
} from '@/lib/server/faskes/fasilitas.server'

export const emailLogin = createServerFn({ method: 'POST' })
  .validator((data: { email: string; password: string }) => {
    const raw = data as unknown
    if (
      !raw ||
      typeof raw !== 'object' ||
      typeof (raw as { email?: unknown }).email !== 'string' ||
      typeof (raw as { password?: unknown }).password !== 'string'
    ) {
      throw new Error('Input login tidak valid.')
    }
    return data
  })
  .handler(async ({ data }): Promise<HasilLogin> => {
    return await loginWithEmailPassword(data.email, data.password)
  })

export const getSessionToken = createServerFn({ method: 'GET' })
  .validator((data?: { fresh?: boolean }) => ({
    fresh: Boolean(data?.fresh),
  }))
  .handler(async ({ data }) => {
    const sessionToken = getCookie('session')
    if (!sessionToken) throw new Error('Unauthorized')
    const session = await touchSession(sessionToken, {
      bypassCache: data.fresh,
    })
    const wilayah = session.profile.isAdmin
      ? null
      : await wilayahUntukPengguna(session.profile.id)
    return { ...session, wilayah }
  })

export const logoutSession = createServerFn({ method: 'POST' }).handler(
  async () => {
    await destroySession(getCookie('session'))
    return { success: 200 }
  },
)

export const authSessionToken = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const sessionToken = getCookie('session')
    if (!sessionToken) throw new Error('Unauthorized')
    const session = await touchSession(sessionToken)
    const wilayah = session.profile.isAdmin
      ? null
      : await wilayahUntukPengguna(session.profile.id)
    return next({
      context: { sessionToken, profile: session.profile, wilayah },
    })
  },
)

// bypassCache agar pencabutan hak admin lewat CLI langsung ditolak.
export const authAdminSession = createMiddleware({ type: 'function' }).server(
  async ({ next }) => {
    const sessionToken = getCookie('session')
    if (!sessionToken) throw new Error('Unauthorized')
    const session = await touchSession(sessionToken, { bypassCache: true })
    if (!session.profile.isAdmin) throw new Error('Forbidden')
    return next({ context: { sessionToken, profile: session.profile } })
  },
)

function pastikanFormBuilderAktif() {
  if (!FORM_BUILDER_AKTIF) throw new Error('Form Builder sedang dinonaktifkan.')
}

export const listSurveyors = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async () => {
    return await querySurveyors()
  })

export interface SasaranListRow {
  ref: string
  rawId: string
  nik: string
  nikValid: boolean
  needsUpdate: boolean
  nama: string
  kelurahan: string
  status: 'Sudah' | 'Belum'
  tgl: string | null
  kunjunganRumah: number
}

export interface SasaranListResult {
  rows: SasaranListRow[]
  total: number
}

export interface SurveyRow {
  id: string
  tanggal: string
  nik: string | null
  ref: string | null
  nama: string
  nikKk: string | null
  kelurahan: string
  petugas: string
  formNama: string
  formKode: string | null
  formVersion: number
}

export interface DashboardData {
  totals: { warga: number; dikunjungi: number; kunjunganRumah: number }
  kelurahan: KelurahanStat[]
  prioritasKelurahan: PrioritasKelurahan[]
  recent: SurveyRow[]
}

export const getSasaranList = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator(
    (data: {
      q?: string
      status?: string
      kel?: string
      page?: number
      all?: boolean
    }) => data,
  )
  .handler(async ({ data, context }): Promise<SasaranListResult> => {
    const q = data.q ?? ''
    const status = (data.status ?? 'all') as 'all' | 'Sudah' | 'Belum'
    const result = await querySasaranListPaged({
      q,
      status,
      kel: context.wilayah?.kelurahan ?? data.kel ?? 'all',
      page: data.page ?? 1,
      pageSize: 10,
      all: data.all ?? false,
    })
    const stats = await querySurveyStatsByNik(
      data.all ? undefined : result.rows.map((w) => w.nik),
      false,
    )
    const byNik = new Map(stats.map((s) => [s.nik, s]))
    const rows: SasaranListRow[] = result.rows.map((w) => {
      // Baris import ber-NIK sementara (derive raw_id) memang tidak akan ketemu di `surveys` (belum dikunjungi).
      const st = byNik.get(w.nik)
      return {
        ref: w.ref,
        rawId: w.rawId,
        nik: w.nik,
        nikValid: w.nikValid,
        needsUpdate: w.needsUpdate,
        nama: w.nama_art,
        kelurahan: w.kelurahan,
        status: w.sudahDiperiksa ? 'Sudah' : 'Belum',
        tgl: st?.terakhir ?? w.terakhirDiperiksa,
        kunjunganRumah: st?.total ?? (w.sudahDiperiksa ? 1 : 0),
      }
    })
    return { rows, total: result.total }
  })

export type SasaranDetailRow = BarisWargaGabungan & RiwayatSasaran

export const getSasaranDetail = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator((data: { ref: string }) => data)
  .handler(
    async ({
      data,
      context,
    }): Promise<{
      warga: SasaranDetailRow | null
      surveys: SurveyRow[]
      pemeriksaan: {
        tanggal: string | null
        petugas: string | null
        item: ReturnType<typeof ringkasPemeriksaanSasaran>
      }
    }> => {
      const found = await querySasaranByRef(data.ref)
      if (
        found &&
        context.wilayah &&
        found.kelurahan.localeCompare(context.wilayah.kelurahan, 'id', {
          sensitivity: 'base',
        }) !== 0
      )
        throw new Error('Data sasaran berada di luar wilayah kerja akun ini.')
      if (!found)
        return {
          warga: null,
          surveys: [],
          pemeriksaan: { tanggal: null, petugas: null, item: [] },
        }

      const [surveys, riwayat, riwayatKR] = await Promise.all([
        querySurveysWithWarga(500, found.nik, {
          kelurahan: context.wilayah?.kelurahan,
        }),
        queryRiwayatKsUntukNik(
          found.rawId ? found.rawId : found.nik,
          context.wilayah?.kelurahan,
        ),
        queryRiwayatKRTerbaru({
          nik: found.nikValid ? found.nik : '',
          namaKk: found.nama_kk,
          kelurahan: found.kelurahan,
          kecamatan: found.kecamatan,
          rt: found.rt,
          rw: found.rw,
        }),
      ])
      const memberKey = getMemberKey({
        nik: found.nikValid ? found.nik : '',
        nama: found.nama_art,
        tglLahir: found.tgl_lahir,
      })
      const item = ringkasPemeriksaanSasaran(
        memberKey ? (riwayatKR.penilaian[memberKey] ?? []) : [],
      )
      return {
        warga: { ...found, ...riwayat },
        surveys,
        pemeriksaan: {
          tanggal: item.length > 0 ? riwayatKR.tanggal : null,
          petugas: item.length > 0 ? riwayatKR.petugas : null,
          item,
        },
      }
    },
  )

export const getDashboardData = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async ({ context }): Promise<DashboardData> => {
    // Jangan gagalkan seluruh dashboard jika form kunjungan belum di-seed.
    const [
      warga,
      wargaImport,
      stats,
      recent,
      prioritasKunjungan,
      daftarPrioritas,
    ] = await Promise.all([
      queryWargaSudahDiperiksa(context.wilayah?.kelurahan),
      queryWargaImportUntukCakupan(context.wilayah?.kelurahan),
      querySurveyStatsByNik(
        undefined,
        true,
        undefined,
        context.wilayah?.kelurahan,
      ),
      querySurveysWithWarga(50, undefined, {
        kelurahan: context.wilayah?.kelurahan,
      }),
      queryKunjunganPrioritas(undefined, context.wilayah?.kelurahan).catch(
        () => [],
      ),
      queryPrioritas().catch(() => []),
    ])
    const visited = new Set(stats.map((s) => s.nik))
    const kelurahan = kelurahanStatDari(wargaImport, stats)
    const prioritasKelurahan = hitungPrioritasKelurahan({
      warga: warga.map((w) => ({
        nik: w.nik,
        nama: w.nama_art,
        kelurahan: w.kelurahan,
        ref: w.publicId,
        namaKk: w.nama_kk,
      })),
      dikunjungi: visited,
      kunjungan: prioritasKunjungan,
      daftarPrioritas,
    })
    return {
      totals: {
        warga: warga.length,
        dikunjungi: visited.size,
        kunjunganRumah: stats.reduce((a, s) => a + s.total, 0),
      },
      kelurahan,
      prioritasKelurahan,
      recent,
    }
  })

export interface LaporanKunjunganData {
  kunjunganRumah: SurveyRow[]
  cakupanKelurahan: KelurahanStat[]
  prioritasKelurahan: PrioritasKelurahan[]
}

/**
 * Muat seluruh data tab Kunjungan di /laporan dalam satu panggilan agar
 * query lateral JSONB `querySurveyStatsByNik` cukup dieksekusi sekali
 * dan denominator populasi antara kartu cakupan & Kelurahan View selalu sama.
 */
export const getLaporanKunjunganData = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator((data?: { dari?: string; sampai?: string }) => data ?? {})
  .handler(async ({ data, context }): Promise<LaporanKunjunganData> => {
    const dari = tanggalIsoValid(data.dari)
    const sampai = tanggalIsoValid(data.sampai)
    const rentangTerbalik = Boolean(dari && sampai && dari > sampai)
    const rentang = { dari, sampai }
    const opsiKr = { dari, sampai, formKode: KODE_FORM_BAWAAN.kunjunganRumah }

    const [
      kunjunganRumah,
      warga,
      wargaImport,
      stats,
      prioritasKunjungan,
      daftarPrioritas,
    ] = await Promise.all([
      rentangTerbalik
        ? Promise.resolve<SurveyRow[]>([])
        : querySurveysWithWarga(null, undefined, {
            ...opsiKr,
            kelurahan: context.wilayah?.kelurahan,
          }),
      queryWargaSudahDiperiksa(context.wilayah?.kelurahan),
      queryWargaImportUntukCakupan(context.wilayah?.kelurahan),
      rentangTerbalik
        ? Promise.resolve<
            Array<{ nik: string; total: number; terakhir: string | null }>
          >([])
        : querySurveyStatsByNik(
            undefined,
            true,
            opsiKr,
            context.wilayah?.kelurahan,
          ),
      rentangTerbalik
        ? Promise.resolve([])
        : queryKunjunganPrioritas(rentang, context.wilayah?.kelurahan),
      queryPrioritas(),
    ])

    const wargaRingkas = warga.map((w) => ({
      nik: w.nik,
      nama: w.nama_art,
      kelurahan: w.kelurahan,
      ref: w.publicId,
      namaKk: w.nama_kk,
    }))
    const visited = new Set(stats.map((s) => s.nik))
    const cakupanKelurahan = kelurahanStatDari(wargaImport, stats, wargaRingkas)
    const prioritasKelurahan = hitungPrioritasKelurahan({
      warga: wargaRingkas,
      dikunjungi: visited,
      kunjungan: prioritasKunjungan,
      daftarPrioritas,
      populasiKelurahan: cakupanKelurahan,
      batasWarga: Number.POSITIVE_INFINITY,
    })

    return {
      kunjunganRumah,
      cakupanKelurahan,
      prioritasKelurahan,
    }
  })

export const getNotifikasiData = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async ({ context }): Promise<NotifikasiData> =>
    ambilNotifikasiData(context.wilayah?.kelurahan),
  )

export const simpanPushSubscriptionFn = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator(
    (d: {
      endpoint: string
      keys: { p256dh: string; auth: string }
      userAgent?: string
    }) => d,
  )
  .handler(async ({ data }) => {
    await simpanPushSubscription(data)
    return { ok: true }
  })

export const getRiwayatSubmit = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator((data: { formId?: number | null; limit?: number }) => data)
  .handler(
    async ({ data, context }): Promise<BarisRiwayatSubmit[]> =>
      await queryRiwayatSubmit({
        formId: data.formId ?? null,
        limit: data.limit ?? 200,
        kelurahan: context.wilayah?.kelurahan,
      }),
  )

export const getFormAdaSubmit = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(
    async ({
      context,
    }): Promise<
      Array<{ formId: number; nama: string; jumlahSubmit: number }>
    > => await queryFormAdaSubmit(context.wilayah?.kelurahan),
  )

export const getDetailSubmit = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator((data: { surveyId: string }) => data)
  .handler(
    async ({
      data,
      context,
    }): Promise<{
      answers: BarisJawabanSubmit[]
      row: BarisIsianForm | null
    }> => {
      if (
        context.wilayah &&
        !(await surveyDalamWilayah(data.surveyId, context.wilayah.kelurahan))
      )
        throw new Error('Submit berada di luar wilayah kerja akun ini.')
      const answers = await queryJawabanSubmit(data.surveyId)
      return { answers, row: await queryRingkasanSubmit(data.surveyId) }
    },
  )

export const getAnggotaSubmit = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator((data: { surveyId: string }) => data)
  .handler(async ({ data, context }): Promise<AnggotaRingkas[]> => {
    if (
      context.wilayah &&
      !(await surveyDalamWilayah(data.surveyId, context.wilayah.kelurahan))
    )
      throw new Error('Submit berada di luar wilayah kerja akun ini.')
    return await queryAnggotaSubmit(data.surveyId)
  })

export const getKunjunganRumahTemplate = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async () => {
    const rows = await getKunjunganRumahTemplateRows()
    if (!rows) return null
    const aturan = await muatAturanForm(rows.formVersionId)
    return { ...rows, aturan }
  })

export const listKunjunganRumah = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async ({ context }) => {
    return await listKunjunganRumahRecords(context.wilayah?.kelurahan)
  })

export const cariSasaranWarga = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator((data: { q: string }) => data)
  .handler(
    async ({ data, context }) =>
      await querySasaranWarga(data.q, context.wilayah?.kelurahan),
  )

export const cariRiwayatKs = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator((data: { rawId: string; nik: string }) => data)
  .handler(
    async ({ data, context }) =>
      await queryRiwayatKsUntukWarga({
        ...data,
        kelurahan: context.wilayah?.kelurahan,
      }),
  )

export const cariAnggotaKeluarga = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator(
    (data: {
      namaKk: string
      nik: string
      kelurahan?: string | null
      kecamatan?: string | null
      rt?: string | null
      rw?: string | null
    }) => data,
  )
  .handler(async ({ data, context }) => {
    const rows = await queryAnggotaKeluarga({
      ...data,
      kelurahan: context.wilayah?.kelurahan ?? data.kelurahan,
    })
    return context.wilayah
      ? rows.filter(
          (r) =>
            (r.kelurahan ?? '').localeCompare(
              context.wilayah!.kelurahan,
              'id',
              { sensitivity: 'base' },
            ) === 0,
        )
      : rows
  })

export const cariPenilaianKunjunganRumahTerakhir = createServerFn({
  method: 'POST',
})
  .middleware([authSessionToken])
  .validator(
    (data: {
      nik: string
      namaKk: string
      kelurahan?: string | null
      kecamatan?: string | null
      rt?: string | null
      rw?: string | null
    }) => data,
  )
  .handler(
    async ({ data, context }) =>
      await queryRiwayatKRTerbaru({
        ...data,
        kelurahan: context.wilayah?.kelurahan ?? data.kelurahan,
      }),
  )

export const getKunjunganRumah = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator((data: { id: string }) => data)
  .handler(async ({ data, context }) => {
    const record = await getKunjunganRumahRecord(data.id)
    if (
      record &&
      context.wilayah &&
      !(await kunjunganDalamWilayah(data.id, context.wilayah.kelurahan))
    )
      throw new Error('Kunjungan berada di luar wilayah kerja akun ini.')
    return record
  })

export const saveKunjunganRumah = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator((data: { record: Record<string, unknown> }) => data)
  .handler(async ({ data, context }) => {
    if (context.wilayah) {
      const info =
        data.record.info && typeof data.record.info === 'object'
          ? (data.record.info as Record<string, unknown>)
          : {}
      data.record.info = {
        ...info,
        kelurahan: context.wilayah.kelurahan,
        petugasId: context.profile.id,
      }
      const anggota = Array.isArray(data.record.anggota)
        ? (data.record.anggota as Array<Record<string, unknown>>)
        : Array.isArray(data.record.anggotaKeluarga)
          ? (data.record.anggotaKeluarga as Array<Record<string, unknown>>)
          : []
      await pastikanNIKDalamWilayah(
        [
          typeof info.nik === 'string' ? info.nik : '',
          ...anggota.map((a) => (typeof a.nik === 'string' ? a.nik : '')),
        ],
        context.wilayah.kelurahan,
      )
    }
    return await saveKunjunganRumahRecord(data.record)
  })

export const updateKunjunganRumah = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator((data: { id: string; record: Record<string, unknown> }) => data)
  .handler(async ({ data, context }) => {
    if (
      context.wilayah &&
      !(await kunjunganDalamWilayah(data.id, context.wilayah.kelurahan))
    )
      throw new Error('Kunjungan berada di luar wilayah kerja akun ini.')
    if (context.wilayah) {
      const info =
        data.record.info && typeof data.record.info === 'object'
          ? (data.record.info as Record<string, unknown>)
          : {}
      data.record.info = {
        ...info,
        kelurahan: context.wilayah.kelurahan,
        petugasId: context.profile.id,
      }
      const anggota = Array.isArray(data.record.anggota)
        ? (data.record.anggota as Array<Record<string, unknown>>)
        : Array.isArray(data.record.anggotaKeluarga)
          ? (data.record.anggotaKeluarga as Array<Record<string, unknown>>)
          : []
      await pastikanNIKDalamWilayah(
        [
          typeof info.nik === 'string' ? info.nik : '',
          ...anggota.map((a) => (typeof a.nik === 'string' ? a.nik : '')),
        ],
        context.wilayah.kelurahan,
      )
    }
    return await updateKunjunganRumahRecord(data.id, data.record)
  })

export const removeKunjunganRumah = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator((data: { id: string }) => data)
  .handler(async ({ data, context }) => {
    if (
      context.wilayah &&
      !(await kunjunganDalamWilayah(data.id, context.wilayah.kelurahan))
    )
      throw new Error('Kunjungan berada di luar wilayah kerja akun ini.')
    await removeKunjunganRumahRecord(data.id)
  })

export const uploadFoto = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator((data: { dataUrl: string; prefix: string }) => {
    if (typeof data.dataUrl !== 'string' || data.dataUrl.length > 3_500_000)
      throw new Error('Ukuran foto melebihi batas')
    return data
  })
  .handler(async ({ data }) => await unggahFoto(data.dataUrl, data.prefix))

export const getFotoUrls = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator((data: { paths: string[] }) => {
    if (!Array.isArray(data.paths) || data.paths.length > 60)
      throw new Error('Daftar foto tidak valid')
    return data
  })
  .handler(async ({ data }) => await signedUrls(data.paths))

export const listKegiatan = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(
    async ({ context }) => await listKegiatanV2(context.wilayah?.kelurahan),
  )

export const getKunjunganRumahMonthlyStats = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(
    async ({ context }) =>
      await queryKunjunganRumahMonthlyStats(context.wilayah?.kelurahan),
  )

export const getKunjunganRumahDashboardPage = createServerFn({
  method: 'GET',
})
  .middleware([authSessionToken])
  .validator((data: KunjunganRumahDashboardPageInput) => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(data.month))
      throw new Error('Periode kunjungan tidak valid')
    if (!Number.isInteger(data.page) || data.page < 1)
      throw new Error('Halaman kunjungan tidak valid')
    if (data.page > 10_000 || data.search.length > 100)
      throw new Error('Filter kunjungan melebihi batas')
    if (!['all', 'balita', 'ibu-hamil', 'lansia'].includes(data.category))
      throw new Error('Kategori sasaran tidak valid')
    if (!['all', 'sehat', 'berisiko'].includes(data.status))
      throw new Error('Status kunjungan tidak valid')
    return data
  })
  .handler(
    async ({ data, context }) =>
      await queryKunjunganRumahDashboardPage(data, context.wilayah?.kelurahan),
  )

export const saveKegiatan = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator((data: { record: Record<string, unknown> }) => data)
  .handler(
    async ({ data, context }) =>
      await simpanKegiatan(
        data.record,
        context.wilayah
          ? {
              kelurahan: context.wilayah.kelurahan,
              actorId: context.profile.id,
            }
          : undefined,
      ),
  )

export const listUserRegistry = createServerFn({ method: 'GET' })
  .middleware([authAdminSession])
  .handler(async () => await listPengguna())

export const listFasKesOpsi = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async () => await listFasKes())

export const saveUserRegistry = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: { id: string | null; row: unknown }) => data)
  .handler(
    async ({ data, context }) =>
      await simpanPengguna(data.id, data.row, {
        actorId: context.profile.id,
        currentSessionToken: context.sessionToken,
      }),
  )

export const setUserRegistryAktif = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: { id: string; aktif: boolean }) => data)
  .handler(async ({ data, context }) => {
    await setPenggunaAktif(data.id, data.aktif, context.profile.id)
  })

export const listPrioritasProgram = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async () => await queryPrioritas())
export const simpanPrioritasProgram = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: { kode?: string; nama: string }) => data)
  .handler(async ({ data }) => await savePrioritas(data))
export const setPrioritasProgramAktif = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: { kode: string; aktif: boolean }) => data)
  .handler(async ({ data }) => await togglePrioritas(data.kode, data.aktif))
export const listFasilitasKelola = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async () => await queryFasilitas())
export const listWilayahKerjaOpsi = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async () => await queryWilayah())
export const simpanFasilitas = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator(
    (data: {
      id?: number
      nama: string
      tipe: string
      alamat: string
      wilayahKerjaId: number
    }) => data,
  )
  .handler(async ({ data }) => await saveFasilitas(data))
export const hapusFasilitas = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: { id: number }) => data)
  .handler(async ({ data }) => await deleteFasilitas(data.id))

export const listPetugasAktif = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator((data: { fasKesId?: number | null }) => data)
  .handler(
    async ({ data, context }) =>
      await listPetugasOpsi(
        context.wilayah ? null : (data.fasKesId ?? null),
        context.wilayah?.kelurahan,
      ),
  )

export const listKaderUntukRekap = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator((data: { fasKesId?: number | null }) => data)
  .handler(
    async ({ data, context }) =>
      await listKaderAktif(
        context.wilayah ? null : (data.fasKesId ?? null),
        context.wilayah?.kelurahan,
      ),
  )

export const listFormBuilder = createServerFn({ method: 'GET' })
  .middleware([authAdminSession])
  .handler(async () => {
    pastikanFormBuilderAktif()
    return await listFormBaru()
  })

export const ambilEditorForm = createServerFn({ method: 'GET' })
  .middleware([authAdminSession])
  .validator((data: { formVersionId: string }) => data)
  .handler(async ({ data }) => {
    pastikanFormBuilderAktif()
    return await ambilDefinisiVersi(data.formVersionId)
  })

export const daftarVersiBuilder = createServerFn({ method: 'GET' })
  .middleware([authAdminSession])
  .validator((data: { formId: number }) => data)
  .handler(async ({ data }) => {
    pastikanFormBuilderAktif()
    return await daftarVersiForm(data.formId)
  })

export const buatFormBuilder = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: { nama: string; deskripsi?: string }) => data)
  .handler(async ({ data, context }) => {
    pastikanFormBuilderAktif()
    return await buatFormBaru({
      nama: data.nama,
      deskripsi: data.deskripsi,
      actorId: context.profile.id,
    })
  })

export const buatDraftBuilder = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: { formId: number; dariVersiId?: string }) => data)
  .handler(async ({ data }) => {
    pastikanFormBuilderAktif()
    return await buatDraftBerikutnya(data.formId, {
      dariVersiId: data.dariVersiId,
    })
  })

export const terbitkanVersiBuilder = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: { formVersionId: string }) => data)
  .handler(async ({ data, context }) => {
    pastikanFormBuilderAktif()
    return await terbitkanVersiForm(data.formVersionId, {
      actorId: context.profile.id,
    })
  })

export const ringkasanHapusDraftBuilder = createServerFn({ method: 'GET' })
  .middleware([authAdminSession])
  .validator((data: { formVersionId: string }) => data)
  .handler(async ({ data }) => {
    pastikanFormBuilderAktif()
    return await ringkasanHapusDraftVersiForm(data.formVersionId)
  })

export const hapusDraftBuilder = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: { formVersionId: string }) => data)
  .handler(async ({ data, context }) => {
    pastikanFormBuilderAktif()
    return await hapusDraftVersiForm(data.formVersionId, {
      actorId: context.profile.id,
    })
  })

export const ringkasanHapusFormBuilder = createServerFn({ method: 'GET' })
  .middleware([authAdminSession])
  .validator((data: { formId: number }) => data)
  .handler(async ({ data }) => {
    pastikanFormBuilderAktif()
    return await ringkasanHapusForm(data.formId)
  })

export const hapusFormBuilder = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator(
    (data: {
      formId: number
      hapusPermanent?: boolean
      konfirmasiNama?: string | null
    }) => data,
  )
  .handler(async ({ data, context }) => {
    pastikanFormBuilderAktif()
    return await hapusForm({
      formId: data.formId,
      hapusPermanent: data.hapusPermanent,
      konfirmasiNama: data.konfirmasiNama ?? null,
      actorId: context.profile.id,
    })
  })

export const buildFormBuilder = createServerFn({ method: 'POST' })
  .middleware([authAdminSession])
  .validator((data: BuildFormVersionInput) => data)
  .handler(async ({ data, context }): Promise<BuildFormVersionResult> => {
    pastikanFormBuilderAktif()
    // Timpa actorId dari sisi server agar klien tidak bisa memalsukan jejak audit.
    return await buildFormVersion({ ...data, actorId: context.profile.id })
  })

export const listFormulir = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async () => await daftarFormulirTerisi())

export const listFormulirForNav = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .handler(async () => {
    const all = await daftarFormulirTerisi()
    return all.filter((f) => f.kode !== KODE_FORM_BAWAAN.kunjunganRumah)
  })

export const ambilFormulir = createServerFn({ method: 'GET' })
  .middleware([authSessionToken])
  .validator((data: { formVersionId: string }) => data)
  .handler(async ({ data }) => await ambilFormulirUntukIsi(data.formVersionId))

export const simpanFormulir = createServerFn({ method: 'POST' })
  .middleware([authSessionToken])
  .validator((data: Omit<SimpanFormulirInput, 'actorId'>) => data)
  .handler(async ({ data, context }) => {
    if (context.wilayah && data.wargaNik)
      await pastikanNIKDalamWilayah([data.wargaNik], context.wilayah.kelurahan)
    return await simpanFormulirRuntime({
      ...data,
      petugasId: context.wilayah ? context.profile.id : data.petugasId,
      actorId: context.profile.id,
    })
  })
