const POLA_REF_SASARAN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function refSasaranValid(ref: string): boolean {
  return POLA_REF_SASARAN.test(ref.trim())
}
