import { useState } from 'react'
import { KELS } from '@/lib/constants'
import type { Peserta } from '@/hooks/survey/use-kegiatan'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Checkbox } from '@/components/ui/Checkbox'
import { Select } from '@/components/ui/Select'
import { cn, CARD_SHELL } from '@/lib/utils'

export interface PesertaPanelProps {
  participants: Peserta[]
  onAdd: (nama: string, kel: string, hadir: boolean) => void
  onToggle?: (index: number, hadir: boolean) => void
  onRemove?: (index: number) => void
  defaultKelurahan?: string
  lockKelurahan?: boolean
}

export function PesertaPanel({
  participants,
  onAdd,
  onToggle,
  onRemove,
  defaultKelurahan,
  lockKelurahan = false,
}: PesertaPanelProps) {
  const [nama, setNama] = useState('')
  const [kel, setKel] = useState<string>(defaultKelurahan ?? KELS[0])
  const [hadir, setHadir] = useState(false)

  const submit = () => {
    if (!nama.trim()) return
    onAdd(nama.trim(), kel, hadir)
    setNama('')
    setHadir(false)
  }

  return (
    <div className={cn(CARD_SHELL, 'p-3.5')}>
      <b className="text-[13px] text-ink">
        Daftar Peserta{' '}
        <span className="text-muted">({participants.length})</span>
      </b>

      {participants.length > 0 ? (
        <div className="mt-2.5 grid gap-2">
          {participants.map((p, i) => (
            <div
              key={i}
              className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] items-center gap-2 max-md:grid-cols-1"
            >
              <Input value={p.nama} size="sm" readOnly />
              <Select
                value={p.kel}
                className="py-2 text-xs"
                aria-label={`Kelurahan peserta ${i + 1}`}
              >
                <option>{p.kel}</option>
              </Select>
              <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink">
                <Checkbox
                  size="sm"
                  checked={p.hadir}
                  onChange={(e) => onToggle?.(i, e.target.checked)}
                />
                Hadir
              </label>
              {onRemove ? (
                <Button variant="danger" size="sm" onClick={() => onRemove(i)}>
                  Hapus
                </Button>
              ) : null}
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-2 text-xs text-muted">Belum ada peserta.</p>
      )}

      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_minmax(0,110px)] gap-2 max-md:grid-cols-1">
        <Input
          value={nama}
          size="sm"
          placeholder="Nama peserta"
          onChange={(e) => setNama(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
        <Select
          value={kel}
          onChange={(e) => setKel(e.target.value)}
          disabled={lockKelurahan}
          className="py-2 text-xs"
        >
          {[
            ...new Set([
              ...(defaultKelurahan ? [defaultKelurahan] : []),
              ...KELS,
            ]),
          ].map((k) => (
            <option key={k} value={k}>
              {k}
            </option>
          ))}
        </Select>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-ink">
          <Checkbox
            size="sm"
            checked={hadir}
            onChange={(e) => setHadir(e.target.checked)}
          />
          Sudah hadir
        </label>
        <Button size="sm" onClick={submit}>
          + Tambah peserta
        </Button>
      </div>
    </div>
  )
}
