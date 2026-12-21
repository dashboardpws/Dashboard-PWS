import { useMemo, useState } from 'react'
import { useToast } from '@/providers/toast'
import { DataTable, MobileRow, Td, Tr } from '@/components/shared/DataTable'
import { SectionCard } from '@/components/ui/SectionCard'
import { FormField } from '@/components/ui/FormField'
import { Toolbar } from '@/components/ui/Toolbar'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { AdminModal } from './AdminModal'
import {
  isValidEmail,
  normalkanEmail,
  validasiPasswordBaru,
} from '@/lib/auth/login-policy'
import type { BarisPengguna, OpsiFasilitas } from '@/lib/petugas/user-registry'
import type { DraftPengguna } from '@/hooks/petugas/use-user-registry'

interface Props {
  pengguna: BarisPengguna[]
  fasilitas: OpsiFasilitas[]
  save: (id: string | null, draft: DraftPengguna) => Promise<void>
  setAktif: (id: string, aktif: boolean) => Promise<void>
}

interface FormDlg {
  title: string
  id: string | null
  isAdmin: boolean
  hasPassword: boolean
  form: {
    nama: string
    email: string
    password: string
    fasKesId: string
    phone: string
    on: boolean
  }
  errs: Record<string, string>
}

export function UserSection({ pengguna, fasilitas, save, setAktif }: Props) {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [filterFasilitas, setFilterFasilitas] = useState('all')
  const [dlg, setDlg] = useState<FormDlg | null>(null)
  const [saving, setSaving] = useState(false)

  const terfilter = useMemo(() => {
    const query = q.trim().toLowerCase()
    return pengguna.filter(
      (p) =>
        (filter === 'all' || (filter === 'on' ? p.aktif : !p.aktif)) &&
        (filterFasilitas === 'all' ||
          String(p.fasKesId ?? '') === filterFasilitas) &&
        (!query ||
          p.nama.toLowerCase().includes(query) ||
          (p.email ?? '').toLowerCase().includes(query) ||
          (p.fasKes ?? '').toLowerCase().includes(query)),
    )
  }, [pengguna, filter, filterFasilitas, q])

  const setForm = (key: keyof FormDlg['form'], value: string) =>
    setDlg((d) =>
      d
        ? {
            ...d,
            form: { ...d.form, [key]: value },
            errs: { ...d.errs, [key]: '' },
          }
        : d,
    )

  const bukaDlg = (edit?: BarisPengguna) => {
    const defaultFas = fasilitas[0] ? String(fasilitas[0].id) : ''
    setDlg({
      title: edit ? 'Ubah akun' : 'Tambah kader',
      id: edit?.id ?? null,
      isAdmin: edit?.isAdmin ?? false,
      hasPassword: edit?.hasPassword ?? false,
      form: {
        nama: edit?.nama ?? '',
        email: edit?.email ?? '',
        password: '',
        fasKesId: edit
          ? edit.fasKesId !== null
            ? String(edit.fasKesId)
            : ''
          : defaultFas,
        phone: edit?.phone ?? '',
        on: edit?.aktif ?? true,
      },
      errs: {},
    })
  }

  const simpanDlg = () => {
    if (!dlg || saving) return
    const nama = dlg.form.nama.trim()
    const email = normalkanEmail(dlg.form.email)
    const password = dlg.form.password
    const fasKesIdRaw = dlg.form.fasKesId.trim()
    const fasKesId = fasKesIdRaw ? Number(fasKesIdRaw) : null

    const errs: Record<string, string> = {}

    if (!nama) {
      errs.nama = 'Wajib isi nama.'
    }

    if (!email) {
      errs.email = 'Wajib isi email.'
    } else if (!isValidEmail(email)) {
      errs.email = 'Format email tidak valid.'
    }

    const butuhPassword = !dlg.id || !dlg.hasPassword
    if (butuhPassword && !password) {
      errs.password = 'Kata sandi wajib diisi.'
    } else if (password.length > 0) {
      const errPw = validasiPasswordBaru(password)
      if (errPw) errs.password = errPw
    }

    if (fasKesIdRaw && (fasKesId === null || !Number.isInteger(fasKesId))) {
      errs.fasKesId = 'Fasilitas kesehatan tidak valid.'
    } else if (!fasKesIdRaw && !dlg.isAdmin) {
      errs.fasKesId = 'Wajib pilih fasilitas kesehatan.'
    }

    if (Object.keys(errs).length > 0) {
      setDlg((d) => (d ? { ...d, errs } : d))
      return
    }

    setSaving(true)
    void save(dlg.id, {
      nama,
      email,
      password: password || undefined,
      fasKesId,
      phone: dlg.form.phone.trim(),
      on: dlg.form.on,
    })
      .then(() => {
        toast('Akun tersimpan.')
        setDlg(null)
      })
      .catch((e: unknown) =>
        toast(e instanceof Error ? e.message : 'Gagal menyimpan akun.'),
      )
      .finally(() => setSaving(false))
  }

  const toggle = (p: BarisPengguna) => {
    const next = !p.aktif
    if (
      !next &&
      !window.confirm(
        `Nonaktifkan "${p.nama}"? Akun ini tidak bisa masuk lagi dan tidak muncul sebagai pilihan petugas, tapi riwayat pencatatan tetap ada.`,
      )
    )
      return
    void setAktif(p.id, next)
      .then(() => toast(`${p.nama} ${next ? 'diaktifkan' : 'dinonaktifkan'}.`))
      .catch((e: unknown) =>
        toast(e instanceof Error ? e.message : 'Gagal mengubah status akun.'),
      )
  }

  return (
    <>
      <SectionCard
        title="Daftar Akun & Kader"
        actions={
          <Button size="sm" variant="primary" onClick={() => bukaDlg()}>
            + Tambah kader
          </Button>
        }
      >
        <Toolbar>
          <Input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Cari nama, email, atau fasilitas…"
            aria-label="Cari akun"
            className="max-w-60 max-md:max-w-none"
          />
          <Select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter status akun"
            className="max-w-44 max-md:max-w-none"
          >
            <option value="all">Semua status</option>
            <option value="on">Aktif</option>
            <option value="off">Nonaktif</option>
          </Select>
          <Select
            value={filterFasilitas}
            onChange={(e) => setFilterFasilitas(e.target.value)}
            aria-label="Filter fasilitas"
            className="max-w-48 max-md:max-w-none"
          >
            <option value="all">Semua fasilitas</option>
            {fasilitas.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nama}
              </option>
            ))}
          </Select>
          <span className="num ml-auto text-sm font-medium text-muted max-md:ml-0">
            {terfilter.length} dari {pengguna.length} akun
          </span>
        </Toolbar>

        <DataTable
          columns={[
            { key: 'nama', label: 'Nama' },
            { key: 'email', label: 'Email' },
            { key: 'wilayah', label: 'Wilayah tugas' },
            { key: 'fasilitas', label: 'Fasilitas' },
            { key: 'kontak', label: 'Kontak' },
            { key: 'status', label: 'Status' },
            { key: 'aksi', label: '' },
          ]}
          rows={terfilter}
          emptyMessage="Tidak ada akun cocok."
          renderRow={(p) => (
            <Tr key={p.id}>
              <Td className="truncate">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-ink">{p.nama}</span>
                  {p.isAdmin ? (
                    <span className="shrink-0 rounded bg-nav-active px-1.5 py-0.5 text-[11px] font-semibold text-[var(--color-accent-ink)]">
                      Admin
                    </span>
                  ) : null}
                </div>
              </Td>
              <Td className="truncate">
                {p.email ? (
                  <span className="text-ink">{p.email}</span>
                ) : (
                  <span className="text-muted">Belum diatur</span>
                )}
              </Td>
              <Td>{p.kel ? `Kel. ${p.kel}` : '—'}</Td>
              <Td>{p.fasKes ?? '—'}</Td>
              <Td className="whitespace-nowrap">{p.phone ?? '—'}</Td>
              <Td>
                <StatusBadge
                  variant={p.aktif ? 'on' : 'off'}
                  value={p.aktif ? 'Aktif' : 'Nonaktif'}
                />
              </Td>
              <Td className="whitespace-nowrap">
                <Button size="sm" onClick={() => bukaDlg(p)}>
                  Ubah
                </Button>{' '}
                <Button size="sm" onClick={() => toggle(p)}>
                  {p.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                </Button>
              </Td>
            </Tr>
          )}
          renderMobileRow={(p) => (
            <MobileRow key={p.id}>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-ink">{p.nama}</span>
                    {p.isAdmin ? (
                      <span className="shrink-0 rounded bg-nav-active px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-accent-ink)]">
                        Admin
                      </span>
                    ) : null}
                  </div>
                  <div className="truncate text-xs text-muted">
                    {p.email ?? 'Email belum diatur'}
                  </div>
                  <div className="text-xs text-muted">
                    {p.kel ? `Kel. ${p.kel}` : 'Tanpa wilayah'} ·{' '}
                    {p.fasKes ?? 'Tanpa fasilitas'}
                  </div>
                </div>
                <StatusBadge
                  variant={p.aktif ? 'on' : 'off'}
                  value={p.aktif ? 'Aktif' : 'Nonaktif'}
                />
              </div>
              <div className="mt-1 text-xs text-muted">{p.phone ?? '—'}</div>
              <div className="mt-2 flex gap-2">
                <Button size="sm" onClick={() => bukaDlg(p)}>
                  Ubah
                </Button>
                <Button size="sm" onClick={() => toggle(p)}>
                  {p.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                </Button>
              </div>
            </MobileRow>
          )}
        />
      </SectionCard>

      {dlg ? (
        <AdminModal
          title={dlg.title}
          onClose={() => setDlg(null)}
          onSave={simpanDlg}
          saving={saving}
        >
          <FormField
            label="Nama lengkap"
            required
            error={dlg.errs.nama}
            invalid={!!dlg.errs.nama}
          >
            <Input
              value={dlg.form.nama}
              onChange={(e) => setForm('nama', e.target.value)}
              invalid={!!dlg.errs.nama}
              placeholder="cth. Ibu Warsini"
            />
          </FormField>

          <FormField
            label="Email"
            required
            error={dlg.errs.email}
            invalid={!!dlg.errs.email}
          >
            <Input
              type="email"
              value={dlg.form.email}
              onChange={(e) => setForm('email', e.target.value)}
              invalid={!!dlg.errs.email}
              placeholder="cth. warsini@puskesmas.id"
              autoComplete="off"
            />
          </FormField>

          <FormField
            label="Kata sandi"
            required={!dlg.id || !dlg.hasPassword}
            hint={
              dlg.id && dlg.hasPassword
                ? 'Minimal 8 karakter. Kosongkan jika tidak ingin mengubah kata sandi.'
                : 'Minimal 8 karakter.'
            }
            error={dlg.errs.password}
            invalid={!!dlg.errs.password}
          >
            <Input
              type="password"
              value={dlg.form.password}
              onChange={(e) => setForm('password', e.target.value)}
              invalid={!!dlg.errs.password}
              placeholder={
                dlg.id && dlg.hasPassword
                  ? 'Kosongkan untuk mempertahankan'
                  : 'Minimal 8 karakter'
              }
              autoComplete="new-password"
            />
          </FormField>

          <FormField
            label="Fasilitas kesehatan"
            required={!dlg.isAdmin}
            error={dlg.errs.fasKesId}
            invalid={!!dlg.errs.fasKesId}
          >
            <Select
              value={dlg.form.fasKesId}
              onChange={(e) => setForm('fasKesId', e.target.value)}
              invalid={!!dlg.errs.fasKesId}
            >
              {dlg.isAdmin ? (
                <option value="">Tanpa fasilitas (Admin saja)</option>
              ) : fasilitas.length === 0 ? (
                <option value="">Belum ada fasilitas</option>
              ) : null}
              {fasilitas.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.nama} — Kel. {f.kel}
                </option>
              ))}
            </Select>
          </FormField>

          <FormField label="No. HP">
            <Input
              value={dlg.form.phone}
              onChange={(e) => setForm('phone', e.target.value)}
              placeholder="cth. 0812xxxx"
              type="tel"
            />
          </FormField>
        </AdminModal>
      ) : null}
    </>
  )
}
