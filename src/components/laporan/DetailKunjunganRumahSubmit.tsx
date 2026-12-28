import type { KunjunganRumahRecord } from '@/lib/kunjungan-rumah/types'
import { fmtDate } from '@/lib/utils'

interface Props {
  record: KunjunganRumahRecord
}

function LabelNilai({ label, value }: { label: string; value: string }) {
  if (!value.trim()) return null
  return (
    <div className="min-w-0 rounded-[6px] border border-line-2 bg-surface-warm px-3.5 py-2.5">
      <dt className="text-xs font-medium text-muted">{label}</dt>
      <dd className="mt-1 break-words text-sm font-medium text-ink-strong">
        {value}
      </dd>
    </div>
  )
}

function judulKunci(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .replace(/^./, (huruf) => huruf.toLocaleUpperCase('id-ID'))
}

export function DetailKunjunganRumahSubmit({ record }: Props) {
  const anggotaById = new Map(
    record.anggota.map((anggota) => [anggota.id, anggota]),
  )
  const sanitasi = Object.entries(record.sanitasi).map(([key, value]) => ({
    label: judulKunci(key),
    value: typeof value === 'boolean' ? (value ? 'Ya' : 'Tidak') : value,
  }))
  const info = [
    ['Tanggal kunjungan', fmtDate(record.info.tglPengumpulan)],
    ['Nama KK', record.info.namaKK],
    ['NIK sasaran utama', record.info.nik],
    ['Alamat', record.info.alamat],
    ['Kelurahan', record.info.kelurahan],
    ['Kecamatan', record.info.kecamatan],
    ['Posyandu', record.info.posyandu],
    ['Puskesmas', record.info.puskesmas],
    ['Petugas', record.info.petugasNama],
  ] as const

  return (
    <div className="grid gap-5">
      <section>
        <h3 className="mb-2 text-sm font-semibold text-ink-strong">
          Data keluarga
        </h3>
        <dl className="grid gap-2.5 sm:grid-cols-2">
          {info.map(([label, value]) => (
            <LabelNilai key={label} label={label} value={value} />
          ))}
        </dl>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-ink-strong">
          Sanitasi dan kondisi kesehatan
        </h3>
        <dl className="grid gap-2.5 sm:grid-cols-2">
          {sanitasi.map(({ label, value }) => (
            <LabelNilai key={label} label={label} value={value} />
          ))}
        </dl>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-ink-strong">
          Anggota keluarga ({record.anggota.length})
        </h3>
        {record.anggota.length === 0 ? (
          <p className="text-sm text-muted">Tidak ada anggota keluarga.</p>
        ) : (
          <div className="overflow-auto rounded-[6px] border border-line-2">
            <table className="w-full border-collapse text-[13px]">
              <thead className="bg-surface-warm">
                <tr>
                  {[
                    'Nama',
                    'NIK',
                    'Hubungan KK',
                    'Tanggal lahir',
                    'Kehadiran',
                  ].map((label) => (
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
                {record.anggota.map((anggota, index) => (
                  <tr
                    key={anggota.id || `${anggota.nik}-${index}`}
                    className="border-b border-line-2 last:border-none"
                  >
                    <td className="px-2.5 py-2 font-medium text-ink-strong">
                      {anggota.nama || '—'}
                    </td>
                    <td className="num whitespace-nowrap px-2.5 py-2 text-muted">
                      {anggota.nik || '—'}
                    </td>
                    <td className="px-2.5 py-2">{anggota.hubKK || '—'}</td>
                    <td className="num whitespace-nowrap px-2.5 py-2">
                      {anggota.tglLahir ? fmtDate(anggota.tglLahir) : '—'}
                    </td>
                    <td className="px-2.5 py-2">
                      {anggota.hadir ? 'Hadir' : 'Tidak hadir'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-ink-strong">
          Penilaian sasaran ({record.penilaian.length})
        </h3>
        {record.penilaian.length === 0 ? (
          <p className="text-sm text-muted">Tidak ada penilaian sasaran.</p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {record.penilaian.map((penilaian, index) => {
              const anggota = anggotaById.get(penilaian.anggotaId)
              const nilai = Object.entries(penilaian.values).filter(
                ([, value]) => value.trim() !== '',
              )
              const prioritas = penilaian.prioritas.join(', ')
              return (
                <div
                  key={penilaian.id || `${penilaian.anggotaId}-${index}`}
                  className="rounded-[6px] border border-line-2 bg-surface-warm px-3.5 py-2.5"
                >
                  <div className="text-sm font-semibold text-ink-strong">
                    {anggota?.nama || 'Anggota'} ·{' '}
                    {judulKunci(penilaian.sasaran)}
                  </div>
                  {nilai.length > 0 ? (
                    <dl className="mt-2 grid gap-1.5">
                      {nilai.map(([key, value]) => (
                        <div key={key} className="flex gap-2 text-[13px]">
                          <dt className="text-muted">{judulKunci(key)}:</dt>
                          <dd className="font-medium text-ink">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : null}
                  {prioritas ? (
                    <p className="mt-2 text-[13px] text-muted">
                      Prioritas:{' '}
                      <span className="font-medium text-ink">{prioritas}</span>
                    </p>
                  ) : null}
                </div>
              )
            })}
          </div>
        )}
      </section>

      {record.masalah.some((item) => item.masalah || item.tindakLanjut) ? (
        <section>
          <h3 className="mb-2 text-sm font-semibold text-ink-strong">
            Masalah dan tindak lanjut
          </h3>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {record.masalah
              .filter((item) => item.masalah || item.tindakLanjut)
              .map((item, index) => (
                <div
                  key={item.id || index}
                  className="rounded-[6px] border border-line-2 bg-surface-warm px-3.5 py-2.5 text-sm"
                >
                  {item.nama ? (
                    <div className="font-semibold text-ink-strong">
                      {item.nama}
                    </div>
                  ) : null}
                  {item.masalah ? (
                    <p className="mt-1 text-ink">Masalah: {item.masalah}</p>
                  ) : null}
                  {item.tindakLanjut ? (
                    <p className="mt-1 text-muted">
                      Tindak lanjut: {item.tindakLanjut}
                    </p>
                  ) : null}
                </div>
              ))}
          </div>
        </section>
      ) : null}
    </div>
  )
}
