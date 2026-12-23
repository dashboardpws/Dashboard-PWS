import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { AppShell } from '@/components/layout'
import { FormBuilderSection } from '@/components/kelola/FormBuilderSection'
import { DetailHeader } from '@/components/shared'
import { requireAdmin } from '@/lib/auth/auth'
import { FORM_BUILDER_AKTIF } from '@/lib/features'

export const Route = createFileRoute('/kelola_/form-builder/$formId')({
  beforeLoad: async () => {
    await requireAdmin()
    if (!FORM_BUILDER_AKTIF) throw redirect({ to: '/kelola' })
  },
  component: FormBuilderPage,
})

function FormBuilderPage() {
  const { formId } = Route.useParams()
  const navigate = useNavigate()
  const id = Number(formId)

  return (
    <AppShell>
      <DetailHeader
        breadcrumb={[
          { label: 'Kelola', href: '/kelola' },
          { label: 'Form Builder', href: '/kelola' },
          { label: 'Editor Form' },
        ]}
        onBack={() => navigate({ to: '/kelola' })}
        title="Form Builder"
      />
      {Number.isInteger(id) && id > 0 ? (
        <FormBuilderSection mode="editor" selectedFormId={id} />
      ) : (
        <p className="mt-4 text-sm text-destructive">ID form tidak valid.</p>
      )}
    </AppShell>
  )
}
