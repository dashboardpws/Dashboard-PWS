import { useEffect, useMemo, useState } from 'react'
import type { KegiatanRecord } from '@/hooks/survey/use-kegiatan'
import { JENIS_KEGIATAN, KELS, PAGE_SIZE } from '@/lib/constants'
import {
  downloadCsv,
  fmtDate,
  formatAngka,
  formatNamaWilayah,
  normalisasiWilayah,
  pctOf,
} from '@/lib/utils'
import { useToast } from '@/providers/toast'
import { DataTable } from '@/components/shared'
import { MobileRow, Td, Tr } from '@/components/shared/DataTable'
import { SectionCard, StatCard } from '@/components/ui'
import { KelStatsGrid } from '@/components/laporan/KelStatsGrid'
import { KopSection } from '@/components/laporan/KopSection'
import { KopSurat } from '@/components/laporan/KopSurat'
import { KopTable } from '@/components/laporan/KopTable'
import { paginate } from '@/lib/laporan/report-shared'

export interface KegiatanLaporanSectionProps {
  rows: KegiatanRecord[]
  dari: string
  sampai: string
  kel: string
  jenis: string
  posy: string
  cari: string
  ttdNama: string
  setTtdNama: (v: string) => void
  ttdJabatan: string
  setTtdJabatan: (v: string) => void
}

export function KegiatanLaporanSection({
  rows,
  dari,
  sampai,
  kel,
  jenis,
  posy,
  cari,
  ttdNama,
  setTtdNama,
  ttdJabatan,
  setTtdJabatan,
}: KegiatanLaporanSectionProps) {
  const toast = useToast()
  const [page, setPage] = useState(1)
  const [judul, setJudul] = useState(
    'Laporan Kegiatan Pemberdayaan · Kota Pasuruan',
  )

  useEffect(() => {
    setPage(1)
  }, [dari, sampai, kel, jenis, posy, cari])

  const filtered = useMemo(() => {
    const q = cari.trim().toLowerCase()
    return rows.filter(
      (r) =>
        (!dari || r.tgl >= dari) &&
        (!sampai || r.tgl <= sampai) &&
        (kel === 'all' ||
          normalisasiWilayah(r.kel) === normalisasiWilayah(kel)) &&
        (jenis === 'all' || r.jenis === jenis) &&
        (posy === 'all' || r.posy === posy) &&
        (!q ||
          r.nama.toLowerCase().includes(q) ||
          r.petugas.toLowerCase().includes(q) ||
          r.lokasi.toLowerCase().includes(q)),
    )
  }, [rows, dari, sampai, kel, jenis, posy, cari])

  const totalKegiatan = filtered.length
  const totalPeserta = filtered.reduce((a, r) => a + r.total, 0)
  const totalHadir = filtered.reduce((a, r) => a + r.hadir, 0)
  const pctHadir = pctOf(totalHadir, totalPeserta)

  const kelStats = KELS.map((k) => {
    const sub = filtered.filter(
      (r) => normalisasiWilayah(r.kel) === normalisasiWilayah(k),
    )
    return {
      kel: k,
      n: sub.length,
      pct: pctOf(sub.length, totalKegiatan),
    }
  })

  const jenisStats = JENIS_KEGIATAN.map((j) => {
    const sub = filtered.filter((r) => r.jenis === j)
    return {
      jenis: j,
      n: sub.length,
      pct: pctOf(sub.length, totalKegiatan),
    }
  })

  const { maxPage, pageClamped, pageRows, info } = paginate(
    filtered,
    page,
    PAGE_SIZE,
  )
  const kopRows = filtered.slice(0, 60)

  const downloadKegiatanCsv = () => {
    const head = [
      'No',
      'Tanggal',
      'Jam',
      'Nama',
      'Jenis',
      'Kelurahan',
      'Posyandu',
      'Lokasi',
      'Petugas',
      'Target',
      'Hadir',
      'Total',
      'Foto',
      'Deskripsi',
    ]
    const csvRows = filtered.map((r, i) => [
      i + 1,
      r.tgl,
      r.jam,
      r.nama,
      r.jenis,
      r.kel,
      r.posy,
      r.lokasi,
      r.petugas,
      r.target,
      r.hadir,
      r.total,
      r.foto,
      r.deskripsi,
    ])
    downloadCsv('laporan-kegiatan.csv', head, csvRows)
    toast('File CSV kegiatan diunduh.')
  }

  const copyKegiatanSummary = () => {
    const text = [
      'Laporan Kegiatan Pemberdayaan · Kota Pasuruan',
      `Periode ${fmtDate(dari)} s.d. ${fmtDate(sampai)}`,
      `Total ${totalKegiatan} kegiatan · ${totalHadir}/${totalPeserta} hadir (${pctHadir}%)`,
      `${kelStats.map((s) => `Kel. ${s.kel}: ${s.n}`).join(' · ')}`,
    ].join('\n')
    navigator.clipboard
      .writeText(text)
      .then(() => toast('Ringkasan kegiatan disalin.'))
      .catch(() => toast('Gagal menyalin ringkasan.'))
  }

  return (
    <>
      <div className="no-print mt-5 grid grid-cols-4 divide-x divide-line overflow-hidden rounded-[8px] border border-line bg-surface max-md:grid-cols-2 max-md:divide-x-0">
        <StatCard
          flush
          caption="Total kegiatan"
          value={totalKegiatan}
          className="max-md:border-b max-md:border-r max-md:border-line"
        />
        <StatCard
          flush
          caption="Total peserta"
          value={totalPeserta}
          className="max-md:border-b max-md:border-line"
        />
        <StatCard
          flush
          caption="Peserta hadir"
          value={totalHadir}
          className="max-md:border-r max-md:border-line"
        />
        <StatCard
          flush
          caption="Tingkat kehadiran"
          value={`${pctHadir}%`}
          progress={pctHadir}
        />
      </div>

      <div className="no-print">
        <KelStatsGrid stats={kelStats} unit="kegiatan" />
        {jenisStats.some((s) => s.n > 0) ? (
          <p className="num mt-3 text-xs text-muted">
            {jenisStats
              .filter((s) => s.n > 0)
              .map((s) => `${s.jenis}: ${s.n}`)
              .join(' · ')}
          </p>
        ) : null}
      </div>

      <SectionCard className="no-print" title="Daftar Kegiatan">
        <DataTable
          flat
          columns={[
            { key: 'no', label: 'No', align: 'right' },
            { key: 'tgl', label: 'Tanggal' },
            { key: 'nama', label: 'Kegiatan' },
            { key: 'wilayah', label: 'Lokasi' },
            { key: 'petugas', label: 'Petugas' },
            { key: 'peserta', label: 'Hadir', align: 'right' },
          ]}
          rows={pageRows}
          emptyMessage="Belum ada kegiatan pada periode ini."
          renderRow={(r, i) => (
            <Tr key={i}>
              <Td className="num text-right">
                {(pageClamped - 1) * PAGE_SIZE + i + 1}
              </Td>
              <Td className="num whitespace-nowrap">
                {fmtDate(r.tgl)}{' '}
                {r.jam ? <span className="text-muted">{r.jam}</span> : null}
              </Td>
              <Td>
                <div className="font-medium text-ink-strong">{r.nama}</div>
                <div className="mt-0.5 text-xs text-muted">{r.jenis}</div>
              </Td>
              <Td>
                <div>
                  Kel. {formatNamaWilayah(r.kel)} {r.posy ? `· ${r.posy}` : ''}
                </div>
                <div className="mt-0.5 text-xs text-muted">{r.lokasi}</div>
              </Td>
              <Td className="text-muted">{r.petugas}</Td>
              <Td className="num whitespace-nowrap text-right">
                <div className="font-medium text-ink-strong">
                  {r.hadir}/{r.total}
                </div>
                <div className="text-xs text-muted">{r.foto} foto</div>
              </Td>
            </Tr>
          )}
          renderMobileRow={(r, i) => (
            <MobileRow key={i}>
              <div className="text-sm font-semibold text-ink-strong">
                {r.nama}
              </div>
              <div className="num mt-0.5 text-xs text-muted">
                {r.jenis} · {fmtDate(r.tgl)} {r.jam}
              </div>
              <div className="mt-1 text-xs text-muted">
                Kel. {formatNamaWilayah(r.kel)} {r.posy ? `· ${r.posy}` : ''} ·{' '}
                {r.lokasi}
              </div>
              <div className="num mt-1.5 flex items-center justify-between gap-2 text-xs text-muted">
                <span>{r.petugas}</span>
                <span>
                  {r.hadir}/{r.total} hadir · {r.foto} foto
                </span>
              </div>
            </MobileRow>
          )}
          info={info}
          page={pageClamped}
          canPrev={pageClamped > 1}
          canNext={pageClamped < maxPage}
          onPrev={() => setPage((p) => Math.max(1, p - 1))}
          onNext={() => setPage((p) => Math.min(maxPage, p + 1))}
        />
      </SectionCard>

      <KopSection
        title="Cetak & Unduh Laporan Kegiatan"
        judul={judul}
        setJudul={setJudul}
        judulLabel="Judul laporan kegiatan"
        ttdNama={ttdNama}
        setTtdNama={setTtdNama}
        ttdJabatan={ttdJabatan}
        setTtdJabatan={setTtdJabatan}
        countText={`${formatAngka(filtered.length)} kegiatan`}
        csvLabel="Unduh CSV"
        onDownloadCsv={downloadKegiatanCsv}
        onCopySummary={copyKegiatanSummary}
      />

      <KopSurat
        judul={judul}
        subtitle={`Periode ${fmtDate(dari)} s.d. ${fmtDate(sampai)} · ${filtered.length} kegiatan · ${totalHadir}/${totalPeserta} hadir (${pctHadir}%)`}
        ttdNama={ttdNama}
        ttdJabatan={ttdJabatan}
      >
        <KopTable
          headers={['No', 'Tanggal', 'Kegiatan', 'Lokasi', 'Petugas', 'Hadir']}
          colSpan={6}
          emptyMessage="Belum ada kegiatan pada periode ini."
          rows={kopRows}
          renderRow={(r, i) => (
            <tr key={i} className="border-b border-line-2 last:border-none">
              <td className="num px-3 py-2 text-right">{i + 1}</td>
              <td className="num whitespace-nowrap px-3 py-2">
                {fmtDate(r.tgl)} {r.jam ? `· ${r.jam}` : ''}
              </td>
              <td className="px-3 py-2">
                <div className="font-medium text-ink-strong">{r.nama}</div>
                <div className="text-xs text-muted">{r.jenis}</div>
              </td>
              <td className="whitespace-nowrap px-3 py-2">
                Kel. {formatNamaWilayah(r.kel)} {r.posy ? `· ${r.posy}` : ''} ·{' '}
                {r.lokasi}
              </td>
              <td className="px-3 py-2 text-muted">{r.petugas}</td>
              <td className="num whitespace-nowrap px-3 py-2 text-right">
                {r.hadir}/{r.total}
              </td>
            </tr>
          )}
        />
      </KopSurat>
    </>
  )
}
