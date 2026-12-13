import type { SasaranKey } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-form'
import type {
  KunjunganRumahLayoutGroup,
  KunjunganRumahTemplateField,
} from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'

export interface SubbagianKelompok {
  key: string
  title: string
  fields: KunjunganRumahTemplateField[]
}

export interface SubbagianIsian {
  key: string
  title: string
  fields: KunjunganRumahTemplateField[]
  subgroups: SubbagianKelompok[]
  checks: KunjunganRumahTemplateField[]
}

export interface SubbagianCentang {
  key: string
  title: string
  fields: KunjunganRumahTemplateField[]
}

interface AturanSubbagian {
  key: string
  title: string
  order: number
  subKey?: string
  subTitle?: string
  subOrder?: number
}

// Label tampilan dirapikan per field ID agar label bawaan seperti "tempat" atau
// "TD periksa 1 thn - hasil" tidak mengulang judul subbagiannya di layar.
const LABEL_TAMPILAN: Record<string, string> = {
  k1Tempat: 'Tempat',
  k1Tanggal: 'Tanggal',
  k1Petugas: 'Petugas',
  k2Tempat: 'Tempat',
  k2Tanggal: 'Tanggal',
  k2Petugas: 'Petugas',
  k3Tempat: 'Tempat',
  k3Tanggal: 'Tanggal',
  k3Petugas: 'Petugas',
  k4Tempat: 'Tempat',
  k4Tanggal: 'Tanggal',
  k4Petugas: 'Petugas',
  k5Tempat: 'Tempat',
  k5Tanggal: 'Tanggal',
  k5Petugas: 'Petugas',
  k6Tempat: 'Tempat',
  k6Tanggal: 'Tanggal',
  k6Petugas: 'Petugas',
  kelasIbuTempat: 'Tempat',
  kelasIbuTanggal: 'Tanggal',
  kelasIbuPetugas: 'Petugas',
  skriningJiwaTempat: 'Tempat',
  skriningJiwaTanggal: 'Tanggal',
  skriningJiwaPetugas: 'Petugas',
  kf1Tempat: 'Tempat',
  kf1Tanggal: 'Tanggal',
  kf1Petugas: 'Petugas',
  kf2Tempat: 'Tempat',
  kf2Tanggal: 'Tanggal',
  kf2Petugas: 'Petugas',
  kf3Tempat: 'Tempat',
  kf3Tanggal: 'Tanggal',
  kf3Petugas: 'Petugas',
  kf4Tempat: 'Tempat',
  kf4Tanggal: 'Tanggal',
  kf4Petugas: 'Petugas',
  vitATanggal: 'Tanggal pemberian',
  kn0Tanggal: 'Tanggal',
  kn0Tempat: 'Tempat',
  kn0Petugas: 'Bidan / dokter',
  kn1Tanggal: 'Tanggal',
  kn1Tempat: 'Tempat',
  kn1Petugas: 'Bidan / dokter',
  kn2Tanggal: 'Tanggal',
  kn2Tempat: 'Tempat',
  kn2Petugas: 'Bidan / dokter',
  kn3Tanggal: 'Tanggal',
  kn3Tempat: 'Tempat',
  kn3Petugas: 'Bidan / dokter',
  edukasiNakesMateri: 'Materi edukasi',
  edukasiNakesTanggal: 'Tanggal edukasi',
  laporNakesTanggal: 'Tanggal lapor ke nakes',
  obatCacingTanggal: 'Tanggal minum obat cacing',
  vitA6_11Bulan: 'Vitamin A 6-11 bln (bulan pemberian)',
  vitA12Bulan: 'Vitamin A >11 bln (bulan pemberian)',
  mtKepatuhan: 'Kepatuhan konsumsi MT pangan lokal',
  ptmTD: 'Hasil tekanan darah',
  ptmGD: 'Hasil gula darah',
  ptmTdCek: 'Periksa tekanan darah setahun terakhir',
  ptmGdCek: 'Periksa gula darah setahun terakhir',
  anemiaTanggal: 'Tanggal skrining (1 tahun terakhir)',
  tdDiagnosaTgl: 'Tanggal terdiagnosa hipertensi',
  tdPeriksaSetahunTanggal: 'Tanggal',
  tdPeriksaSetahunTempat: 'Tempat',
  tdPeriksaSetahunHasil: 'Hasil',
  tdAdaObat: 'Ada obat hipertensi',
  tdMinum24: 'Minum obat 24 jam terakhir',
  gdDiagnosaTgl: 'Tanggal terdiagnosa DM',
  gdPeriksaSetahunTanggal: 'Tanggal',
  gdPeriksaSetahunTempat: 'Tempat',
  gdPeriksaSetahunHasil: 'Hasil',
  gdPeriksaSebulanTanggal: 'Tanggal',
  gdPeriksaSebulanTempat: 'Tempat',
  gdPeriksaSebulanHasil: 'Hasil',
  gdAdaObat: 'Ada obat DM',
  gdMinum24: 'Minum obat 24 jam terakhir',
  aksTempat: 'Tempat',
  aksTanggal: 'Tanggal',
  skilasTempat: 'Tempat',
  skilasTanggal: 'Tanggal',
  tglDiagnosa: 'Tanggal terdiagnosa TBC',
  tempatDiagnosa: 'Tempat diagnosa',
  periksaTgl: 'Tanggal pemeriksaan terakhir',
  tempatPeriksa: 'Tempat pemeriksaan',
  kontakEratJenis: 'Jenis kontak erat',
  pmtKek: 'Ada PMT untuk Bumil KEK',
}

function kapitalAwal(teks: string): string {
  const bersih = teks.trim()
  if (!bersih) return bersih
  return bersih.charAt(0).toUpperCase() + bersih.slice(1)
}

export function rapikanLabelField(
  field: KunjunganRumahTemplateField,
): KunjunganRumahTemplateField {
  const khusus = LABEL_TAMPILAN[field.id]
  if (khusus) return { ...field, label: khusus }

  // Hapus awalan berulang "Imunisasi X bln - " dan "PMBA: " karena sudah
  // masuk ke subbagiannya masing-masing.
  const imunMatch = field.label.match(/^Imunisasi\s+\d+\s*bln\s*[-–]\s*(.+)$/i)
  if (imunMatch?.[1]) return { ...field, label: imunMatch[1].trim() }

  const pmbaMatch = field.label.match(/^PMBA\s*:\s*(.+)$/i)
  if (pmbaMatch?.[1]) return { ...field, label: kapitalAwal(pmbaMatch[1]) }

  return { ...field, label: kapitalAwal(field.label) }
}

function aturanUntukField(
  sasaran: SasaranKey,
  fieldId: string,
): AturanSubbagian | null {
  if (sasaran === 'ibu-hamil') {
    const kMatch = fieldId.match(/^k([1-6])(?:Tempat|Tanggal|Petugas)$/)
    if (kMatch) {
      const n = Number(kMatch[1])
      return {
        key: `k${n}`,
        title: `Pemeriksaan Kehamilan K${n}`,
        order: n,
      }
    }
    if (fieldId.startsWith('kelasIbu'))
      return { key: 'kelas-ibu', title: 'Kelas Ibu Hamil', order: 7 }
    if (fieldId.startsWith('skriningJiwa'))
      return {
        key: 'skrining-jiwa',
        title: 'Skrining Kesehatan Jiwa',
        order: 8,
      }
    if (
      fieldId.startsWith('edukasiNakes') ||
      fieldId === 'paraf' ||
      fieldId === 'laporNakesTanggal'
    )
      return {
        key: 'edukasi-tindak-lanjut',
        title: 'Edukasi & Tindak Lanjut',
        order: 9,
      }
    return null
  }

  if (sasaran === 'bersalin-nifas') {
    if (
      [
        'tglPersalinan',
        'pukul',
        'usiaKehamilan',
        'penolong',
        'tempat',
        'namaTempat',
        'keadaanIbu',
        'jenisSakit',
        'kunjunganTgl',
        'kbPasca',
      ].includes(fieldId)
    )
      return { key: 'persalinan', title: 'Persalinan', order: 1 }
    const kfMatch = fieldId.match(/^kf([1-4])(?:Tempat|Tanggal|Petugas)$/)
    if (kfMatch) {
      const n = Number(kfMatch[1])
      return {
        key: `kf${n}`,
        title: `Kunjungan Nifas ${n} (KF${n})`,
        order: 1 + n,
      }
    }
    if (fieldId === 'vitATanggal')
      return { key: 'vitamin-a', title: 'Vitamin A', order: 6 }
    if (
      fieldId.startsWith('edukasiNakes') ||
      fieldId === 'laporNakesTanggal' ||
      fieldId === 'paraf'
    )
      return {
        key: 'edukasi-tindak-lanjut',
        title: 'Edukasi & Tindak Lanjut',
        order: 7,
      }
    return null
  }

  if (sasaran === 'bayi') {
    if (['tglTimbang', 'bb', 'pb', 'lk'].includes(fieldId))
      return {
        key: 'penimbangan',
        title: 'Penimbangan & Pengukuran',
        order: 1,
      }
    const knJudul: Record<string, { title: string; order: number }> = {
      '0': { title: 'Pelayanan Neonatal KN0 (0-6 jam)', order: 2 },
      '1': { title: 'Pelayanan Neonatal KN1 (6-48 jam)', order: 3 },
      '2': { title: 'Pelayanan Neonatal KN2 (3-7 hari)', order: 4 },
      '3': { title: 'Pelayanan Neonatal KN3 (8-28 hari)', order: 5 },
    }
    const knMatch = fieldId.match(/^kn([0-3])(?:Tanggal|Tempat|Petugas)$/)
    const knKey = knMatch?.[1]
    if (knKey && knJudul[knKey]) {
      const info = knJudul[knKey]
      return { key: `kn${knKey}`, title: info.title, order: info.order }
    }
    if (
      fieldId.startsWith('edukasiNakes') ||
      fieldId === 'laporNakesTanggal' ||
      fieldId === 'paraf'
    )
      return {
        key: 'edukasi-tindak-lanjut',
        title: 'Edukasi & Tindak Lanjut',
        order: 6,
      }
    return null
  }

  if (sasaran === 'balita') {
    if (['tglTimbang', 'bb', 'pb', 'lk'].includes(fieldId))
      return {
        key: 'penimbangan',
        title: 'Penimbangan & Pengukuran',
        order: 1,
      }
    if (
      [
        'obatCacingTanggal',
        'vitA6_11Bulan',
        'vitA12Bulan',
        'mtKepatuhan',
      ].includes(fieldId)
    )
      return {
        key: 'suplementasi',
        title: 'Suplementasi & Vitamin A',
        order: 2,
      }
    if (
      fieldId.startsWith('edukasiNakes') ||
      fieldId === 'laporNakesTanggal' ||
      fieldId === 'paraf'
    )
      return {
        key: 'edukasi-tindak-lanjut',
        title: 'Edukasi & Tindak Lanjut',
        order: 3,
      }
    return null
  }

  if (sasaran === 'remaja') {
    if (['tglTimbang', 'bb', 'pbTb', 'merokok'].includes(fieldId))
      return {
        key: 'penimbangan',
        title: 'Penimbangan & Perilaku',
        order: 1,
      }
    if (['ptmTD', 'ptmGD', 'ptmTdCek', 'ptmGdCek'].includes(fieldId))
      return {
        key: 'ptm-15',
        title: 'PTM (Usia ≥ 15 tahun)',
        order: 2,
      }
    if (fieldId === 'anemiaTanggal')
      return {
        key: 'anemia',
        title: 'Anemia (Skrining Hb)',
        order: 3,
      }
    if (fieldId.startsWith('skriningJiwa'))
      return {
        key: 'skrining-jiwa',
        title: 'Skrining Kesehatan Jiwa',
        order: 4,
      }
    if (fieldId.startsWith('edukasiNakes') || fieldId === 'paraf')
      return {
        key: 'edukasi-tindak-lanjut',
        title: 'Edukasi & Paraf',
        order: 5,
      }
    return null
  }

  if (sasaran === 'dewasa' || sasaran === 'lansia') {
    if (fieldId.startsWith('tdPeriksaSetahun'))
      return {
        key: 'tekanan-darah',
        title: 'Tekanan Darah (TD)',
        order: 1,
        subKey: 'td-1-thn',
        subTitle: 'Pemeriksaan 1 tahun terakhir',
        subOrder: 1,
      }
    if (fieldId.startsWith('td'))
      return { key: 'tekanan-darah', title: 'Tekanan Darah (TD)', order: 1 }
    if (fieldId.startsWith('gdPeriksaSetahun'))
      return {
        key: 'gula-darah',
        title: 'Gula Darah (DM)',
        order: 2,
        subKey: 'gd-1-thn',
        subTitle: 'Pemeriksaan 1 tahun terakhir',
        subOrder: 1,
      }
    if (fieldId.startsWith('gdPeriksaSebulan'))
      return {
        key: 'gula-darah',
        title: 'Gula Darah (DM)',
        order: 2,
        subKey: 'gd-1-bln',
        subTitle: 'Pemeriksaan 1 bulan terakhir',
        subOrder: 2,
      }
    if (fieldId.startsWith('gd'))
      return { key: 'gula-darah', title: 'Gula Darah (DM)', order: 2 }
    if (fieldId.startsWith('skriningJiwa'))
      return {
        key: 'skrining-jiwa',
        title: 'Skrining Kesehatan Jiwa',
        order: 3,
      }
    if (fieldId.startsWith('aks'))
      return {
        key: 'skrining-geriatri',
        title: 'Skrining Geriatri',
        order: 4,
        subKey: 'geriatri-aks',
        subTitle: 'AKS (Aktivitas Kehidupan Sehari-hari)',
        subOrder: 1,
      }
    if (fieldId.startsWith('skilas'))
      return {
        key: 'skrining-geriatri',
        title: 'Skrining Geriatri',
        order: 4,
        subKey: 'geriatri-skilas',
        subTitle: 'SKILAS',
        subOrder: 2,
      }
    if (
      fieldId === 'merokok' ||
      fieldId === 'kb' ||
      fieldId.startsWith('edukasiNakes') ||
      fieldId === 'paraf'
    )
      return {
        key: 'lainnya-edukasi',
        title: 'Perilaku & Edukasi',
        order: 5,
      }
    return null
  }

  // Sisa sasaran yang mungkin adalah 'tbc'.
  if (
    [
      'tglDiagnosa',
      'tempatDiagnosa',
      'periksaTgl',
      'tempatPeriksa',
      'namaPmo',
      'kontakEratJenis',
      'merokok',
    ].includes(fieldId)
  )
    return {
      key: 'pemeriksaan-tbc',
      title: 'Pemeriksaan & Pengobatan TBC',
      order: 1,
    }
  if (
    fieldId.startsWith('edukasiNakes') ||
    fieldId === 'laporNakesTanggal' ||
    fieldId === 'paraf'
  )
    return {
      key: 'edukasi-tindak-lanjut',
      title: 'Edukasi & Tindak Lanjut',
      order: 2,
    }

  return null
}

// Checkbox tertentu punya kaitan langsung dengan subbagian isian (mis. obat TD,
// obat DM, atau cek PTM ≥ 15 tahun), sehingga lebih mudah dipahami kader bila
// diletakkan tepat di dalam subbagiannya.
const BOOL_IKUT_SUBBAGIAN: Partial<Record<SasaranKey, ReadonlySet<string>>> = {
  remaja: new Set(['ptmTdCek', 'ptmGdCek']),
  dewasa: new Set(['tdAdaObat', 'tdMinum24', 'gdAdaObat', 'gdMinum24']),
  lansia: new Set(['tdAdaObat', 'tdMinum24', 'gdAdaObat', 'gdMinum24']),
}

/**
 * Mengelompokkan field isian (`sasaran:kolom`) dan checkbox terkait ke dalam
 * subbagian yang jelas judulnya agar kader tidak melihat deretan input berulang.
 */
export function kelompokkanIsianSasaran(
  sasaran: SasaranKey,
  kolomFields: readonly KunjunganRumahTemplateField[],
  boolFields: readonly KunjunganRumahTemplateField[],
  layoutGroups: readonly KunjunganRumahLayoutGroup[],
): {
  subbagian: SubbagianIsian[]
  sisaBools: KunjunganRumahTemplateField[]
} {
  const layoutByKey = new Map(layoutGroups.map((g) => [g.key, g]))
  const map = new Map<
    string,
    {
      title: string
      order: number
      fields: KunjunganRumahTemplateField[]
      subgroups: Map<
        string,
        { title: string; order: number; fields: KunjunganRumahTemplateField[] }
      >
      checks: KunjunganRumahTemplateField[]
    }
  >()

  const ambilAtauBuat = (key: string, title: string, order: number) => {
    const ada = map.get(key)
    if (ada) return ada
    const baru = {
      title,
      order,
      fields: [],
      subgroups: new Map<
        string,
        { title: string; order: number; fields: KunjunganRumahTemplateField[] }
      >(),
      checks: [],
    }
    map.set(key, baru)
    return baru
  }

  for (const field of kolomFields) {
    const rapi = rapikanLabelField(field)
    const aturan = aturanUntukField(sasaran, field.id)
    if (aturan) {
      const target = ambilAtauBuat(aturan.key, aturan.title, aturan.order)
      if (aturan.subKey && aturan.subTitle) {
        const subAda = target.subgroups.get(aturan.subKey)
        if (subAda) subAda.fields.push(rapi)
        else
          target.subgroups.set(aturan.subKey, {
            title: aturan.subTitle,
            order: aturan.subOrder ?? 0,
            fields: [rapi],
          })
      } else {
        target.fields.push(rapi)
      }
      continue
    }
    const groupKey = field.layoutGroup ?? ''
    const layout = groupKey ? layoutByKey.get(groupKey) : undefined
    const targetKey = layout ? `layout:${layout.key}` : 'tambahan'
    const targetTitle = layout?.label ?? 'Isian tambahan'
    const targetOrder = layout ? 100 + layout.order : 999
    ambilAtauBuat(targetKey, targetTitle, targetOrder).fields.push(rapi)
  }

  const boolIkut = BOOL_IKUT_SUBBAGIAN[sasaran]
  const sisaBools: KunjunganRumahTemplateField[] = []
  for (const field of boolFields) {
    if (boolIkut?.has(field.id)) {
      const aturan = aturanUntukField(sasaran, field.id)
      if (aturan) {
        ambilAtauBuat(aturan.key, aturan.title, aturan.order).checks.push(
          rapikanLabelField(field),
        )
        continue
      }
    }
    sisaBools.push(field)
  }

  const subbagian = [...map.entries()]
    .filter(
      ([, item]) =>
        item.fields.length > 0 ||
        item.subgroups.size > 0 ||
        item.checks.length > 0,
    )
    .sort((a, b) => a[1].order - b[1].order)
    .map(([key, item]) => ({
      key,
      title: item.title,
      fields: item.fields,
      subgroups: [...item.subgroups.entries()]
        .filter(([, sub]) => sub.fields.length > 0)
        .sort((a, b) => a[1].order - b[1].order)
        .map(([subKey, sub]) => ({
          key: subKey,
          title: sub.title,
          fields: sub.fields,
        })),
      checks: item.checks,
    }))

  return { subbagian, sisaBools }
}

export interface KelompokCentangSasaran {
  umum: KunjunganRumahTemplateField[]
  imunisasi: SubbagianCentang[]
  pmba: KunjunganRumahTemplateField[]
}

const PMBA_IDS = new Set([
  'makanPokok',
  'proteinHewani',
  'proteinNabati',
  'lemak',
  'buahSayur',
])

function usiaImunisasi(field: KunjunganRumahTemplateField): number | null {
  const idMatch = field.id.match(/^imun(\d+)/)
  if (idMatch) return Number(idMatch[1])
  const labelMatch = field.label.match(/^Imunisasi\s+(\d+)\s*bln/i)
  if (labelMatch) return Number(labelMatch[1])
  return null
}

/**
 * Memisahkan daftar centang kondisi/pelayanan agar checklist Imunisasi (bayi &
 * balita) dikelompokkan per usia dan PMBA punya subbagian tersendiri.
 */
export function kelompokkanCentangSasaran(
  boolFields: readonly KunjunganRumahTemplateField[],
): KelompokCentangSasaran {
  const umum: KunjunganRumahTemplateField[] = []
  const pmba: KunjunganRumahTemplateField[] = []
  const imunPerUsia = new Map<number, KunjunganRumahTemplateField[]>()

  for (const field of boolFields) {
    const usia = usiaImunisasi(field)
    if (usia !== null) {
      const daftar = imunPerUsia.get(usia) ?? []
      daftar.push(rapikanLabelField(field))
      imunPerUsia.set(usia, daftar)
      continue
    }
    if (PMBA_IDS.has(field.id) || /^PMBA\s*:/i.test(field.label)) {
      pmba.push(rapikanLabelField(field))
      continue
    }
    umum.push(rapikanLabelField(field))
  }

  const imunisasi: SubbagianCentang[] = [...imunPerUsia.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([usia, fields]) => ({
      key: `imun-${usia}`,
      title: `Usia ${usia} bulan`,
      fields,
    }))

  return { umum, imunisasi, pmba }
}
