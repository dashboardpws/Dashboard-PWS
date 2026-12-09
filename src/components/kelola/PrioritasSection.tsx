import { SectionCard } from '@/components/ui/SectionCard'
import { Button } from '@/components/ui/Button'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { useToast } from '@/providers/toast'
import { usePrioritas } from '@/hooks/prioritas/use-prioritas'
import { prioritasSistem } from '@/lib/prioritas/prioritas'

export function PrioritasSection() {
  const toast = useToast()
  const { prioritas, loading, save, setAktif } = usePrioritas()
  const tambah = () => {
    const nama = window.prompt('Nama prioritas baru')
    if (nama === null) return
    void save(null, nama)
      .then(() => toast('Prioritas tersimpan.'))
      .catch((e: unknown) =>
        toast(e instanceof Error ? e.message : 'Gagal menyimpan prioritas.'),
      )
  }
  const ubah = (kode: string, namaLama: string) => {
    const nama = window.prompt('Nama prioritas', namaLama)
    if (nama === null) return
    void save(kode, nama)
      .then(() => toast('Nama prioritas diperbarui.'))
      .catch((e: unknown) =>
        toast(e instanceof Error ? e.message : 'Gagal menyimpan prioritas.'),
      )
  }
  return (
    <SectionCard
      title="Prioritas Program"
      actions={
        <Button size="sm" variant="primary" onClick={tambah}>
          + Tambah prioritas
        </Button>
      }
    >
      {loading ? (
        <p className="text-sm text-muted">Memuat prioritas…</p>
      ) : (
        <div className="divide-y divide-line-2">
          {prioritas.map((p) => {
            const sistem = prioritasSistem(p.kode)
            return (
              <div
                key={p.kode}
                className="flex flex-wrap items-center justify-between gap-2.5 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="text-sm font-semibold text-ink-strong">
                    {p.nama}
                  </strong>
                  {sistem ? (
                    <span className="rounded-md bg-surface-2 px-2 py-0.5 text-xs font-medium text-muted">
                      Bawaan
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge
                    variant={p.aktif ? 'on' : 'off'}
                    value={p.aktif ? 'Aktif' : 'Nonaktif'}
                  />
                  {!sistem ? (
                    <>
                      <Button size="sm" onClick={() => ubah(p.kode, p.nama)}>
                        Ubah nama
                      </Button>
                      <Button
                        size="sm"
                        onClick={() =>
                          void setAktif(p.kode, !p.aktif).catch((e: unknown) =>
                            toast(
                              e instanceof Error
                                ? e.message
                                : 'Gagal mengubah status.',
                            ),
                          )
                        }
                      >
                        {p.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                      </Button>
                    </>
                  ) : null}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </SectionCard>
  )
}
