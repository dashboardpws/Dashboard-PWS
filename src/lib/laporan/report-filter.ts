import type { SurveyRow } from '@/lib/api/server-fns'

export type BarisFormFilter = {
  formId: number
  nama: string
  jumlahSubmit: number
}

export function formIdOf(
  r: Pick<SurveyRow, 'formNama'>,
  forms: BarisFormFilter[],
): number {
  return forms.find((f) => f.nama === r.formNama)?.formId ?? -1
}

export function cocokDenganForm(
  r: Pick<SurveyRow, 'formNama'>,
  formId: number | 'all',
  forms: BarisFormFilter[],
): boolean {
  return formId === 'all' || formIdOf(r, forms) === formId
}

export function filterByForm<T extends Pick<SurveyRow, 'formNama'>>(
  rows: readonly T[],
  formId: number | 'all',
  forms: BarisFormFilter[],
): T[] {
  return rows.filter((r) => cocokDenganForm(r, formId, forms))
}
