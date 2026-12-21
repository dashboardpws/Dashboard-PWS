import { uploadFoto } from '@/lib/api/server-fns'

export async function uploadFotoDataUrl(
  dataUrl: string,
  prefix = 'kunjungan-rumah',
): Promise<string> {
  const { path } = await uploadFoto({ data: { dataUrl, prefix } })
  return path
}
