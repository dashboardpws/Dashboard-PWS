import { useMemo } from 'react'
import type { KunjunganRumahTemplates } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'
import { sanField } from '@/lib/kunjungan-rumah/models'
import { Checkbox } from '@/components/ui/Checkbox'
import { Select } from '@/components/ui/Select'
import type {
  KunjunganRumahAction,
  KunjunganRumahState,
} from '@/lib/kunjungan-rumah/store/kunjungan-rumah-reducer'

interface Props {
  state: KunjunganRumahState
  templates: KunjunganRumahTemplates
  dispatch: React.Dispatch<KunjunganRumahAction>
}

export function SanitasiSection({ state, templates, dispatch }: Props) {
  const sanitasiFields = useMemo(
    () =>
      templates.sanitasi
        .filter((f) => f.active)
        .sort((a, b) => a.order - b.order),
    [templates.sanitasi],
  )
  const sanitasiChecks = useMemo(
    () => sanitasiFields.filter((f) => f.kind === 'checkbox'),
    [sanitasiFields],
  )
  const sanitasiSelects = useMemo(
    () => sanitasiFields.filter((f) => f.kind === 'select'),
    [sanitasiFields],
  )

  return (
    <div className="mt-6 border-t border-line pt-5">
      <div className="text-sm font-semibold text-ink-strong">
        Sanitasi & lingkungan rumah
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2.5 max-md:grid-cols-2 max-sm:grid-cols-1">
        {sanitasiChecks.map((f) => {
          if (
            f.id === 'jambanSaniter' ||
            f.id === 'airBersih' ||
            f.id === 'jamban'
          )
            return null
          return (
            <label
              key={f.id}
              className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-line bg-surface-warm px-3 py-2 text-sm text-ink transition-colors hover:border-control"
            >
              <Checkbox
                checked={Boolean(sanField(state.sanitasi, f.id))}
                onChange={(e) => {
                  dispatch({
                    type: 'SET_SAN_FIELD',
                    key: f.id,
                    value: e.target.checked,
                  })
                }}
              />
              <span>
                {f.label}
                {f.required ? <span className="text-danger"> *</span> : null}
              </span>
            </label>
          )
        })}
      </div>

      {sanitasiSelects.length > 0 ? (
        <div className="mt-3 grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          {sanitasiSelects.map((f) => {
            const labelBersih = (f.label || 'Pilihan')
              .replace(/^-+\s*|\s*-+$/g, '')
              .replace(/^./, (c) => c.toUpperCase())
            return (
              <label
                key={f.id}
                className="grid gap-1.5 text-sm font-medium text-ink"
              >
                <span>{labelBersih}</span>
                <Select
                  value={String(sanField(state.sanitasi, f.id))}
                  onChange={(e) =>
                    dispatch({
                      type: 'SET_SAN_FIELD',
                      key: f.id,
                      value: e.target.value,
                    })
                  }
                >
                  <option value="">Pilih {labelBersih.toLowerCase()}</option>
                  {(f.options ?? []).map((o) => (
                    <option key={o}>{o}</option>
                  ))}
                </Select>
              </label>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
