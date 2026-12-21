import { createFileRoute } from '@tanstack/react-router'
import { requireAuth } from '@/lib/auth/auth'
import { FormDesigner } from '../components/FormDesigner'

export const Route = createFileRoute('/form-designer')({
  beforeLoad: requireAuth,
  component: RouteComponent,
})

function RouteComponent() {
  return <FormDesigner />
}
