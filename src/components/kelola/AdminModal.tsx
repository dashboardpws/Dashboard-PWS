import { Button } from '@/components/ui/Button'
import { ModalOverlay } from '@/components/ui/ModalOverlay'

interface Props {
  title: string
  onClose: () => void
  onSave: () => void
  saving?: boolean
  children: React.ReactNode
}

export function AdminModal({
  title,
  onClose,
  onSave,
  saving = false,
  children,
}: Props) {
  return (
    <ModalOverlay
      title={title}
      onClose={saving ? () => {} : onClose}
      bodyClassName="mt-3.5 grid gap-3"
      footer={
        <>
          <Button onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button variant="primary" onClick={onSave} disabled={saving}>
            {saving ? 'Menyimpan…' : 'Simpan'}
          </Button>
        </>
      }
    >
      {children}
    </ModalOverlay>
  )
}
