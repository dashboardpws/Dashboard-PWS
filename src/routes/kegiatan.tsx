import { useEffect, useState } from 'react'
import { createFileRoute } from '@tanstack/react-router'
import { useKegiatan } from '@/hooks/survey/use-kegiatan'
import { useKegiatanRecords } from '@/hooks/survey/use-kegiatan-records'
import { usePetugasOpsi } from '@/hooks/petugas/use-petugas-opsi'
import type { KegiatanRow } from '@/hooks/survey/use-kegiatan-records'
import { JENIS_KEGIATAN, KELS } from '@/lib/constants'
import { useFasilitas } from '@/hooks/faskes/use-fasilitas'
import { fmtDate } from '@/lib/utils'
import { useToast } from '@/providers/toast'
import { AppShell } from '@/components/layout'
import {
  DokumentasiPanel,
  HistoryPanel,
  PesertaPanel,
  SuccessPanel,
} from '@/components/shared'
import {
  FillBar,
  FormField,
  HistoryRow,
  PageHeader,
  SaveBar,
  SectionCard,
  Stepper,
  Badge,
  Button,
  ButtonLink,
  Input,
  Select,
  Textarea,
} from '@/components/ui'
import type { Step } from '@/components/ui'
import { requireAuth } from '@/lib/auth/auth'
import { useAuth } from '@/providers/auth'

export const Route = createFileRoute('/kegiatan')({
  beforeLoad: requireAuth,
  component: Kegiatan,
})

function Kegiatan() {
  const { user } = useAuth()
  const k = useKegiatan(user?.isAdmin ? undefined : user?.wilayah?.kelurahan)
  const toast = useToast()
  const { records, loading: recordsLoading, saveRecord } = useKegiatanRecords()
  const { opsi: fasilitas } = useFasilitas()
  const opsiPosyandu = [
    ...new Set([
      ...fasilitas.filter((f) => f.tipe === 'Posyandu').map((f) => f.nama),
      ...records.map((r) => r.posy).filter(Boolean),
    ]),
  ]
  const { petugasOpsi, loading: petugasLoading } = usePetugasOpsi()
  const [saved, setSaved] = useState<KegiatanRow | null>(null)
  const [fotoErr, setFotoErr] = useState('')
  const [saving, setSaving] = useState(false)

  const n = k.peserta.length ? 3 : k.fields.nama ? 2 : 1
  const steps: Step[] = [
    { label: 'Identitas', state: n > 1 ? 'done' : 'now' },
    { label: 'Peserta', state: n > 2 ? 'done' : n === 2 ? 'now' : 'todo' },
    { label: 'Foto', state: n === 3 ? 'now' : 'todo' },
    { label: 'Simpan', state: 'todo' },
  ]

  const handleFiles = (files: File[]) => {
    const skipped = k.addFiles(files)
    if (skipped > 0) {
      const msg = `${skipped} berkas dilewati (bukan foto, lebih dari 2 MB, atau melebihi batas 6 foto).`
      setFotoErr(msg)
      toast(msg)
    } else {
      setFotoErr('')
    }
  }

  const handleSubmit = () => {
    const r = k.submit()
    if (!r) {
      toast('Periksa kembali isian yang wajib diisi.')
      return
    }
    setSaving(true)
    void saveRecord({
      ...r,
      peserta: k.peserta.map((p) => ({ ...p })),
      fotoCaptions: k.fotos.map((f) => f.cap),
    })
      .then((row) => {
        setSaved(row)
        toast(`Kegiatan ${r.nama} tersimpan.`)
      })
      .catch(() => toast('Gagal menyimpan. Coba lagi.'))
      .finally(() => setSaving(false))
  }

  useEffect(() => {
    if (typeof document === 'undefined') return
    if (k.firstMissingRequired) {
      document
        .querySelector<HTMLElement>('[aria-invalid="true"]')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    if (k.pesertaEmpty) {
      document
        .getElementById('peserta-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }
  }, [k.invalid, k.firstMissingRequired, k.pesertaEmpty])

  const handleNext = () => {
    k.clearAll()
    setSaved(null)
    setFotoErr('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <AppShell>
      <PageHeader title="Kegiatan Posyandu" />

      <Stepper steps={steps} />
      <FillBar label="Kelengkapan isian" pct={k.fillPercent} />

      <SectionCard
        title="1. Identitas Kegiatan"
        bodyClassName="grid grid-cols-2 gap-4 max-md:grid-cols-1"
      >
        <FormField
          label="Nama kegiatan"
          required
          invalid={!!k.invalid.nama}
          error="Wajib diisi."
        >
          <Input
            value={k.fields.nama}
            onChange={(e) => k.setField('nama', e.target.value)}
            placeholder="cth. Penyuluhan Gizi Balita"
            invalid={!!k.invalid.nama}
          />
        </FormField>
        <FormField
          label="Petugas"
          required
          invalid={!!k.invalid.petugas}
          error="Wajib diisi."
        >
          <Select
            value={k.fields.petugas}
            onChange={(e) => k.setField('petugas', e.target.value)}
            invalid={!!k.invalid.petugas}
            disabled={petugasLoading}
          >
            <option value="">
              {petugasLoading ? 'Memuat daftar petugas…' : 'Pilih petugas'}
            </option>
            {petugasOpsi.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama} ({p.fasKes})
              </option>
            ))}
          </Select>
        </FormField>
        <div className="grid grid-cols-3 gap-3 md:col-span-2 max-md:grid-cols-1">
          <FormField
            label="Tanggal"
            required
            invalid={!!k.invalid.tgl}
            error="Wajib diisi."
          >
            <Input
              type="date"
              value={k.fields.tgl}
              onChange={(e) => k.setField('tgl', e.target.value)}
              invalid={!!k.invalid.tgl}
            />
          </FormField>
          <FormField label="Jam">
            <Input
              type="time"
              value={k.fields.jam}
              onChange={(e) => k.setField('jam', e.target.value)}
            />
          </FormField>
          <FormField label="Target peserta">
            <Input
              value={k.fields.target}
              onChange={(e) => k.setField('target', e.target.value)}
              placeholder="cth. 25 ibu"
            />
          </FormField>
        </div>
      </SectionCard>

      <SectionCard
        title="2. Kelurahan & Lokasi"
        bodyClassName="grid grid-cols-3 gap-4 max-md:grid-cols-1"
      >
        <FormField label="Jenis kegiatan">
          <Select value={k.jenis} onChange={(e) => k.setJenis(e.target.value)}>
            {JENIS_KEGIATAN.map((j) => (
              <option key={j}>{j}</option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Kelurahan"
          required
          invalid={!!k.invalid.kel}
          error="Wajib diisi."
        >
          <Select
            value={k.fields.kel}
            disabled={!user?.isAdmin}
            onChange={(e) => k.setField('kel', e.target.value)}
            invalid={!!k.invalid.kel}
          >
            <option value="">Pilih kelurahan</option>
            {user?.wilayah?.kelurahan &&
            !KELS.includes(user.wilayah.kelurahan as (typeof KELS)[number]) ? (
              <option value={user.wilayah.kelurahan}>
                {user.wilayah.kelurahan}
              </option>
            ) : null}
            {KELS.map((x) => (
              <option key={x}>{x}</option>
            ))}
          </Select>
        </FormField>
        <FormField label="Posyandu">
          <Select
            value={k.fields.posy}
            onChange={(e) => k.setField('posy', e.target.value)}
          >
            <option value="">Pilih posyandu</option>
            {opsiPosyandu.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </Select>
        </FormField>
        <FormField
          label="Lokasi"
          required
          invalid={!!k.invalid.lokasi}
          error="Wajib diisi."
          className="md:col-span-3"
        >
          <Input
            value={k.fields.lokasi}
            onChange={(e) => k.setField('lokasi', e.target.value)}
            placeholder="cth. Balai RW 02"
            invalid={!!k.invalid.lokasi}
          />
        </FormField>
        <FormField label="Catatan kegiatan" className="md:col-span-3">
          <Textarea
            value={k.fields.deskripsi}
            onChange={(e) => k.setField('deskripsi', e.target.value)}
            placeholder="Ringkasan materi atau hasil kegiatan…"
          />
        </FormField>
      </SectionCard>

      <div id="peserta-section">
        <SectionCard
          title="3. Peserta & Kehadiran"
          actions={
            <Badge variant="ok">
              {k.hadirCount} hadir dari {k.peserta.length}
            </Badge>
          }
        >
          <div className="grid gap-3">
            <PesertaPanel
              participants={k.peserta}
              onAdd={k.addPeserta}
              onToggle={k.togglePeserta}
              onRemove={k.removePeserta}
              defaultKelurahan={
                user?.isAdmin ? undefined : user?.wilayah?.kelurahan
              }
              lockKelurahan={!user?.isAdmin}
            />
            {k.pesertaEmpty ? (
              <span className="text-[13px] font-medium text-danger">
                Tambahkan minimal 1 peserta.
              </span>
            ) : null}
          </div>
        </SectionCard>
      </div>

      <SectionCard title="4. Foto Dokumentasi" sub="Min. 3 foto, maks. 6 foto.">
        <DokumentasiPanel
          fotos={k.fotos}
          onAddFiles={handleFiles}
          onSetCaption={k.setCaption}
          onRemoveFoto={k.removeFoto}
        />
        {fotoErr ? (
          <span className="mt-2 block text-[13px] font-medium text-danger">
            {fotoErr}
          </span>
        ) : null}
      </SectionCard>

      <div className="mt-6 rounded-xl border border-line bg-surface-warm p-4">
        <SaveBar
          onReset={k.clearAll}
          onSubmit={handleSubmit}
          disabled={saving}
          loading={saving}
          submitLabel={saving ? 'Menyimpan…' : 'Simpan Kegiatan'}
        >
          <Button variant="default" onClick={k.loadDemo}>
            Isi contoh
          </Button>
        </SaveBar>
      </div>

      {saved ? (
        <SuccessPanel title={`Kegiatan ${saved.nama} tersimpan.`}>
          <Button variant="primary" onClick={handleNext}>
            Catat kegiatan berikutnya
          </Button>
          <ButtonLink to="/laporan" variant="default">
            Lihat Laporan
          </ButtonLink>
        </SuccessPanel>
      ) : null}

      <SectionCard
        title="Riwayat Kegiatan"
        sub={recordsLoading ? 'Memuat riwayat…' : undefined}
      >
        <HistoryPanel
          items={records.map((r, i) => (
            <HistoryRow key={i} layout="stack">
              <div className="flex flex-wrap items-center gap-2">
                <strong className="font-semibold text-ink-strong">
                  {r.nama}
                </strong>
                <span className="text-muted">· {r.jenis}</span>
              </div>
              <span className="text-[13px] text-muted">
                {fmtDate(r.tgl)} {r.jam ? `pukul ${r.jam}` : ''} · {r.lokasi}
              </span>
              <span className="num text-[13px] text-muted">
                Kel. {r.kel} {r.posy ? `· Posyandu ${r.posy}` : ''} · {r.hadir}/
                {r.total} hadir · {r.foto} foto
              </span>
            </HistoryRow>
          ))}
        />
      </SectionCard>
    </AppShell>
  )
}
