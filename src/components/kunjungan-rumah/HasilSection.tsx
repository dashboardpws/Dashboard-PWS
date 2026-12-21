import { useEffect, useState } from 'react'
import type { KunjunganRumahTemplates } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'
import { Input } from '@/components/ui/Input'
import { Select } from '@/components/ui/Select'
import { RadioCard } from '@/components/ui/RadioCard'
import { FormField } from '@/components/ui/FormField'
import { hasilKind, HASIL_KIND_LABEL } from '@/lib/kunjungan-rumah/hasil'
import { listSurveyors } from '@/lib/api/server-fns'
import type {
  KunjunganRumahAction,
  KunjunganRumahState,
} from '@/lib/kunjungan-rumah/store/kunjungan-rumah-reducer'

interface Props {
  state: KunjunganRumahState
  templates: KunjunganRumahTemplates
  dispatch: React.Dispatch<KunjunganRumahAction>
}

export function HasilSection({ state, templates, dispatch }: Props) {
  const hasilOpsi = templates.hasilOpsi
  const kind = hasilKind(state.hasil)
  const jadwalWajib = kind === 'jadwal'

  const [petugas, setPetugas] = useState<{ id: string; nama: string }[]>([])
  useEffect(() => {
    let hidup = true
    void listSurveyors()
      .then((rows) => {
        if (hidup) setPetugas(rows)
      })
      .catch(() => {
        if (hidup) setPetugas([])
      })
    return () => {
      hidup = false
    }
  }, [])

  const petugasInvalid = !!state.invalid.petugasId || !!state.invalid.ttd
  const petugasErrorId = 'ttd-error'

  return (
    <>
      <div className="mt-4 grid grid-cols-3 gap-3 max-md:grid-cols-1">
        {hasilOpsi.map((h) => (
          <RadioCard
            key={h}
            title={h}
            description={HASIL_KIND_LABEL[hasilKind(h)]}
            inputProps={{
              name: 'hasil',
              checked: state.hasil === h,
              onChange: () => dispatch({ type: 'SET_HASIL', value: h }),
            }}
          />
        ))}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-3 max-md:grid-cols-1">
        <FormField
          label={jadwalWajib ? 'Jadwal ulang' : 'Jadwal kontrol berikutnya'}
          required={jadwalWajib}
          invalid={!!state.invalid.jadwal}
          error="Wajib isi jadwal."
          errorId="jadwal-error"
        >
          <Input
            type="date"
            value={state.jadwal}
            onChange={(e) =>
              dispatch({ type: 'SET_JADWAL', value: e.target.value })
            }
            invalid={!!state.invalid.jadwal}
            aria-describedby={state.invalid.jadwal ? 'jadwal-error' : undefined}
          />
        </FormField>
        <FormField
          label="TTD / nama jelas kader"
          required
          invalid={petugasInvalid}
          error="Wajib dipilih."
          errorId={petugasErrorId}
        >
          <Select
            value={state.info.petugasId}
            onChange={(e) => {
              const id = e.target.value
              const nama = petugas.find((p) => p.id === id)?.nama ?? ''
              dispatch({ type: 'SET_FIELD', key: 'petugasId', value: id })
              dispatch({ type: 'SET_FIELD', key: 'petugasNama', value: nama })
              dispatch({ type: 'SET_TTD', value: nama })
            }}
            invalid={petugasInvalid}
            aria-describedby={petugasInvalid ? petugasErrorId : undefined}
          >
            <option value="">— Pilih Kader —</option>
            {petugas.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nama}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      {state.invalid.hasil ? (
        <span className="mt-2 block text-xs font-semibold text-danger">
          Pilih salah satu hasil kunjungan rumah.
        </span>
      ) : null}
    </>
  )
}
