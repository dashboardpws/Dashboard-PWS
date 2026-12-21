import { useCallback, useEffect, useRef, useState } from 'react'
import { Input, FormField } from '@/components/ui'
import { SaranWargaDropdown } from './SaranWargaDropdown'
import { cariSasaranWarga } from '@/lib/api/server-fns'
import { pesanError } from '@/lib/utils'
import type { SasaranSuggestion } from '@/lib/kunjungan-rumah/sasaran/warga-row'
import type { KolomWarga } from '@/lib/service/form-builder/sumber-opsi'

const MIN_KETIK = 3
const DEBOUNCE_MS = 300

const BARIS_KOSONG: SasaranSuggestion[] = []

const PROPERTI_KOLOM: Record<KolomWarga, 'namaArt' | 'namaKk' | 'nik'> = {
  nama_art: 'namaArt',
  nama_kk: 'namaKk',
  nik: 'nik',
}

const PLACEHOLDER: Record<KolomWarga, string> = {
  nama_art: 'cari nama warga…',
  nama_kk: 'cari nama kepala keluarga…',
  nik: 'cari NIK…',
}

export interface FieldCariWargaProps {
  kolom: KolomWarga
  label: string
  value: unknown
  onChange: (value: unknown) => void
  hint?: string | null
  error?: string | null
  invalid?: boolean
  placeholder?: string
  required?: boolean
  onWargaDipilih?: (row: SasaranSuggestion, nilai: string) => void
}

export function FieldCariWarga({
  kolom,
  label,
  value,
  onChange,
  hint,
  error,
  invalid,
  placeholder,
  required,
  onWargaDipilih,
}: FieldCariWargaProps) {
  const [rows, setRows] = useState<SasaranSuggestion[]>(BARIS_KOSONG)
  const [busy, setBusy] = useState(false)
  const [errorCari, setErrorCari] = useState<string | null>(null)
  const [terbuka, setTerbuka] = useState<SasaranSuggestion[] | null>(null)

  const teks = typeof value === 'string' ? value : ''

  const requestId = useRef(0)

  useEffect(() => {
    const q = teks.trim()
    if (q.length < MIN_KETIK) {
      setTerbuka(null)
      setRows(BARIS_KOSONG)
      return
    }

    setTerbuka((prev) => prev ?? BARIS_KOSONG)
    setBusy(true)
    setErrorCari(null)
    const iniRequest = requestId.current + 1
    requestId.current = iniRequest

    const timer = setTimeout(() => {
      void cariSasaranWarga({ data: { q } })
        .then((hasil) => {
          if (requestId.current !== iniRequest) return
          setRows(hasil)
          setTerbuka(hasil)
        })
        .catch((err: unknown) => {
          if (requestId.current !== iniRequest) return
          setRows(BARIS_KOSONG)
          setTerbuka(null)
          setErrorCari(pesanError(err, 'Gagal mencari warga di Data Sasaran.'))
        })
        .finally(() => {
          if (requestId.current !== iniRequest) return
          setBusy(false)
        })
    }, DEBOUNCE_MS)

    return () => clearTimeout(timer)
  }, [teks])

  const pilih = useCallback(
    (row: SasaranSuggestion) => {
      requestId.current += 1
      setTerbuka(null)
      setRows(BARIS_KOSONG)
      setBusy(false)
      const nilai = row[PROPERTI_KOLOM[kolom]]
      onChange(nilai)
      onWargaDipilih?.(row, nilai)
    },
    [kolom, onChange, onWargaDipilih],
  )

  const tutup = useCallback(() => setTerbuka(null), [])

  const anchor = useRef<HTMLInputElement>(null)
  const buka = useCallback(() => {
    if (teks.trim().length >= MIN_KETIK) setTerbuka(rows)
  }, [teks, rows])

  const klik = useCallback(() => {
    const row =
      rows.find((r) => (r[PROPERTI_KOLOM[kolom]] || '').trim() !== '') ?? null
    if (row) pilih(row)
    else buka()
  }, [rows, kolom, pilih, buka])

  return (
    <FormField
      label={label}
      required={required}
      hint={hint}
      error={error}
      invalid={invalid}
    >
      <div className="relative">
        <Input
          value={teks}
          ref={anchor}
          onChange={(e) => onChange(e.target.value)}
          onFocus={buka}
          onClick={klik}
          placeholder={placeholder ?? PLACEHOLDER[kolom]}
          invalid={invalid}
          disabled={false}
          list={undefined}
          autoComplete="off"
        />
        {terbuka ? (
          <SaranWargaDropdown
            rows={terbuka}
            busy={busy}
            onPilih={pilih}
            onTutup={tutup}
            anchorRef={anchor}
          />
        ) : null}
      </div>
      {errorCari ? (
        <span className="text-xs font-medium text-danger">{errorCari}</span>
      ) : null}
    </FormField>
  )
}
