import { Loader2 } from 'lucide-react'
import { Button } from '@/components/ui'
import { fmtDate } from '@/lib/utils'
import type { AnggotaRingkas } from '@/lib/laporan/anggota-submit'

interface Props {
  anggota: AnggotaRingkas[] | undefined
  memuat: boolean
  galat: boolean
  onCoba: () => void
}

const KOLOM = ['Nama', 'NIK', 'Tgl lahir', 'JK', 'Hubungan KK']

export function AnggotaSubmitDetail({ anggota, memuat, galat, onCoba }: Props) {
  if (memuat) {
    return (
      <div className="flex items-center gap-2 px-1 py-2 text-sm text-muted">
        <Loader2 size={15} className="animate-spin" aria-hidden="true" />
        <span>Memuat anggota keluarga…</span>
      </div>
    )
  }
  if (galat) {
    return (
      <div className="flex flex-wrap items-center gap-3 px-1 py-2 text-sm text-danger">
        <span>Gagal memuat anggota keluarga.</span>
        <Button variant="default" size="sm" onClick={onCoba}>
          Coba lagi
        </Button>
      </div>
    )
  }
  if (!anggota || anggota.length === 0) {
    return (
      <p className="px-1 py-2 text-sm text-muted">
        Tidak ada data anggota keluarga pada catatan ini.
      </p>
    )
  }
  return (
    <div>
      <div className="mb-2 text-[13px] font-semibold text-ink">
        Anggota keluarga ({anggota.length})
      </div>
      <div className="overflow-auto">
        <table className="w-full border-collapse text-[13px]">
          <thead>
            <tr>
              {KOLOM.map((label) => (
                <th
                  key={label}
                  className="whitespace-nowrap border-b border-line px-2.5 py-2 text-left text-xs font-medium text-muted"
                >
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {anggota.map((a, i) => (
              <tr
                key={`${a.nik}-${i}`}
                className="border-b border-line-2 last:border-none"
              >
                <td className="px-2.5 py-2 font-medium text-ink-strong">
                  {a.nama || '—'}
                  <span
                    className={`ml-2 inline-flex whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      a.hadir
                        ? 'border-accent-border bg-accent-light text-accent'
                        : 'border-line bg-surface text-muted'
                    }`}
                  >
                    {a.hadir ? 'Hadir' : 'Tidak hadir'}
                  </span>
                </td>
                <td className="num whitespace-nowrap px-2.5 py-2 text-muted">
                  {a.nik || '—'}
                </td>
                <td className="num whitespace-nowrap px-2.5 py-2">
                  {a.tglLahir ? fmtDate(a.tglLahir) : '—'}
                </td>
                <td className="px-2.5 py-2">{a.jk || '—'}</td>
                <td className="px-2.5 py-2">{a.hubKK || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
