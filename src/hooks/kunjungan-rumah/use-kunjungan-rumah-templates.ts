import { useKunjunganRumahTemplateDb } from './use-kunjungan-rumah-template-db'
import type { KunjunganRumahTemplates } from '@/lib/kunjungan-rumah/template/kunjungan-rumah-templates'

export function useKunjunganRumahTemplates() {
  const {
    templates,
    rulesAutofill,
    rulesVisibilitas,
    loading,
    error,
    source,
    refresh,
  } = useKunjunganRumahTemplateDb()

  return {
    templates,
    rulesAutofill,
    rulesVisibilitas,
    loading,
    error,
    source,
    refresh,
  }
}

export type { KunjunganRumahTemplates }
