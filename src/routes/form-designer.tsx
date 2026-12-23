import { createFileRoute, redirect } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth/auth'
import { FormDesigner } from '../components/FormDesigner'
import { FORM_BUILDER_AKTIF } from '@/lib/features'

export const Route = createFileRoute('/form-designer')({
  beforeLoad: async () => {
    await requireAuth()
    if (!FORM_BUILDER_AKTIF) throw redirect({ to: '/' })
  },
  component: RouteComponent,
})

function RouteComponent() {
  return <FormDesigner />
}
