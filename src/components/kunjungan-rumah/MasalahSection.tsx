import { useMemo } from 'react'
import { X } from 'lucide-react'
import type { KunjunganRumahTemplates } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { FormField } from '@/components/ui/FormField'
import type {
  KunjunganRumahAction,
  KunjunganRumahState,
} from '@/lib/kunjungan-rumah/store/kunjungan-rumah-reducer'

interface Props {
  state: KunjunganRumahState
  templates: KunjunganRumahTemplates
  dispatch: React.Dispatch<KunjunganRumahAction>
}

export function MasalahSection({ state, templates, dispatch }: Props) {
  const masalahFields = useMemo(
    () =>
      templates.masalah
        .filter((f) => f.active)
        .sort((a, b) => a.order - b.order),
    [templates.masalah],
  )

  return (
    <div className="mt-4 grid gap-3">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-ink-strong">
          Masalah & tindak lanjut
        </span>
        <Button
          size="sm"
          variant="default"
          onClick={() => dispatch({ type: 'ADD_MASALAH' })}
        >
          + Tambah masalah
        </Button>
      </div>
      {state.invalid.masalahRequired ? (
        <span className="mb-1 block text-[13px] font-medium text-danger">
          Isi minimal 1 catatan masalah untuk sasaran yang dinilai.
        </span>
      ) : null}
      <div className="grid gap-3.5">
        {state.masalah.map((m) => (
          <div
            key={m.id}
            className="rounded-xl border border-line bg-surface-warm p-4"
          >
            <div className="mb-2 flex items-center justify-end">
              <button
                type="button"
                onClick={() => dispatch({ type: 'REMOVE_MASALAH', id: m.id })}
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-danger-soft hover:text-danger"
                aria-label="Hapus masalah"
              >
                <X size={17} />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-3 max-md:grid-cols-2 max-sm:grid-cols-1">
              {masalahFields.map((f) => {
                const val = m[f.id] ?? ''
                const invalid = !!state.invalid[`masalah:${m.id}:${f.id}`]
                const errorId = `masalah:${m.id}:${f.id}-error`
                if (f.id === 'nama') {
                  return (
                    <FormField
                      key={f.id}
                      label={f.label}
                      required={f.required}
                      invalid={invalid}
                      error="Wajib diisi."
                      hint={f.hint}
                      errorId={errorId}
                    >
                      <Select
                        value={m.anggotaId ?? ''}
                        onChange={(e) => {
                          dispatch({
                            type: 'PILIH_ANGGOTA_MASALAH',
                            id: m.id,
                            anggotaId: e.target.value,
                          })
                        }}
                        aria-describedby={invalid ? errorId : undefined}
                      >
                        <option value="">— Pilih anggota —</option>
                        {state.anggota.map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.nama}
                          </option>
                        ))}
                      </Select>
                    </FormField>
                  )
                }
                return (
                  <FormField
                    key={f.id}
                    label={f.label}
                    required={f.required}
                    invalid={invalid}
                    error="Wajib diisi."
                    hint={f.hint}
                    className={
                      f.id === 'masalah' || f.id === 'tindakLanjut'
                        ? 'col-span-2'
                        : ''
                    }
                    errorId={errorId}
                  >
                    {f.kind === 'date' ? (
                      <Input
                        type="date"
                        value={val}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_MASALAH',
                            id: m.id,
                            key: f.id,
                            value: e.target.value,
                          })
                        }
                        invalid={invalid}
                        aria-describedby={invalid ? errorId : undefined}
                      />
                    ) : f.kind === 'select' ? (
                      <Select
                        value={val}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_MASALAH',
                            id: m.id,
                            key: f.id,
                            value: e.target.value,
                          })
                        }
                        aria-describedby={invalid ? errorId : undefined}
                      >
                        <option value="">Pilih</option>
                        {(f.options ?? []).map((o) => (
                          <option key={o}>{o}</option>
                        ))}
                      </Select>
                    ) : (
                      <Input
                        value={val}
                        onChange={(e) =>
                          dispatch({
                            type: 'UPDATE_MASALAH',
                            id: m.id,
                            key: f.id,
                            value: e.target.value,
                          })
                        }
                        placeholder={
                          f.id === 'masalah'
                            ? 'cth. Hipertensi tidak patuh berobat'
                            : f.id === 'tindakLanjut'
                              ? 'cth. Edukasi & jadwal kontrol'
                              : ''
                        }
                        invalid={invalid}
                        aria-describedby={invalid ? errorId : undefined}
                      />
                    )}
                  </FormField>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
