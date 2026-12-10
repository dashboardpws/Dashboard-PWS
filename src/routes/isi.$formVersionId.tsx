import { createFileRoute } from '@tanstack/react-router'
import { AppShell } from '@/components/layout'
import { ButtonLink, PageHeader, SectionCard } from '@/components/ui'
import { FormulirScene } from '@/components/survey/FormulirScene'
import { useAsyncData } from '@/hooks/use-async-data'
import { ambilFormulir } from '@/lib/api/server-fns'
import { pesanError } from '@/lib/utils'
import type { DefinisiRuntime } from '@/lib/server/survey/form-runtime.server'
import { requireAuth } from '@/lib/auth/auth'

export const Route = createFileRoute('/isi/$formVersionId')({
  beforeLoad: requireAuth,
  component: IsiFormulir,
})

function IsiFormulir() {
  const { formVersionId } = Route.useParams()
  const {
    data: definisi,
    loading,
    error,
  } = useAsyncData<DefinisiRuntime | null>(
    () => ambilFormulir({ data: { formVersionId } }),
    [formVersionId],
    null,
    {
      mapError: (err: unknown) =>
        pesanError(err, 'Formulir tidak dapat dimuat.'),
    },
  )

  if (loading) {
    return (
      <AppShell>
        <PageHeader title="Formulir" />
        <p className="mt-4 text-sm text-muted">Memuat formulir…</p>
      </AppShell>
    )
  }

  if (error || !definisi) {
    return (
      <AppShell>
        <PageHeader title="Formulir tidak tersedia" />
        <SectionCard title="Tidak dapat dibuka">
          <div className="grid gap-3">
            <p className="text-sm font-medium text-danger">
              {error ?? 'Formulir tidak ditemukan atau sudah dinonaktifkan.'}
            </p>
            <ButtonLink
              to="/form"
              search={{ jenis: '' }}
              variant="primary"
              className="w-fit"
            >
              Kembali ke daftar formulir
            </ButtonLink>
          </div>
        </SectionCard>
      </AppShell>
    )
  }

  return <FormulirScene formVersionId={formVersionId} definisi={definisi} />
}
