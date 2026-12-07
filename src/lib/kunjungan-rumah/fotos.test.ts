import { afterEach, describe, expect, it, vi } from 'vitest'
import { MAX_FOTO } from '@/lib/constants'
import { MAX_TOTAL_BYTES, fileToDataUrl, prepareFotos } from './fotos'
import type { KunjunganRumahFoto } from './models'

function jpg(name: string, size: number): File {
  return new File([new Uint8Array(size)], name, { type: 'image/jpeg' })
}

const existingFoto: KunjunganRumahFoto = {
  id: 'f0',
  name: 'lama.jpg',
  dataUrl: 'data:image/jpeg;base64,AAA',
  caption: '',
  takenAt: '2026-02-14T08:00:00.000Z',
}

describe('prepareFotos', () => {
  it('menambah foto valid dengan id, dataUrl, dan takenAt', async () => {
    const { added, skipped } = await prepareFotos([], [jpg('a.jpg', 100)])
    expect(skipped).toBe(0)
    expect(added).toHaveLength(1)
    expect(added[0]).toMatchObject({ name: 'a.jpg', caption: '' })
    expect(added[0]?.dataUrl?.startsWith('data:image/jpeg;base64,')).toBe(true)
    expect(added[0]?.id).toBeTruthy()
    expect(Number.isNaN(Date.parse(added[0]?.takenAt ?? ''))).toBe(false)
  })

  it('melewati bukan-gambar dan file >2MB', async () => {
    const txt = new File(['halo'], 'a.txt', { type: 'text/plain' })
    const big = jpg('big.jpg', 2 * 1024 * 1024 + 1)
    const { added, skipped } = await prepareFotos([], [txt, big])
    expect(added).toHaveLength(0)
    expect(skipped).toBe(2)
  })

  it('menghormati batas maks foto termasuk yang sudah ada', async () => {
    const existing = Array.from({ length: MAX_FOTO }, (_, i) => ({
      ...existingFoto,
      id: `f${i}`,
    }))
    const { added, skipped } = await prepareFotos(existing, [
      jpg('baru.jpg', 100),
    ])
    expect(added).toHaveLength(0)
    expect(skipped).toBe(1)
  })

  it('melewati saat total byte melebihi budget', async () => {
    const base64MelewatiBudget = Math.ceil((MAX_TOTAL_BYTES + 1) * (4 / 3))
    const huge: KunjunganRumahFoto = {
      ...existingFoto,
      dataUrl: `data:image/jpeg;base64,${'A'.repeat(base64MelewatiBudget)}`,
    }
    const { added, skipped } = await prepareFotos(
      [huge],
      [jpg('baru.jpg', 100)],
    )
    expect(added).toHaveLength(0)
    expect(skipped).toBe(1)
  })

  it('file yang gagal dibaca tidak menggagalkan file lain di batch yang sama', async () => {
    const rusak = {
      arrayBuffer: async () => {
        throw new RangeError('too many function arguments')
      },
      type: 'image/jpeg',
      name: 'rusak.jpg',
      size: 100,
    } as unknown as File

    const { added, skipped } = await prepareFotos(
      [],
      [jpg('baik.jpg', 100), rusak],
    )
    expect(added).toHaveLength(1)
    expect(added[0]?.name).toBe('baik.jpg')
    expect(skipped).toBe(1)
  })
})

describe('fileToDataUrl tanpa global Buffer (cabang browser)', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('menghasilkan base64 identik dengan Buffer untuk file di atas batas argumen V8 dan bukan kelipatan chunk', async () => {
    // 256 KB + 7 byte: melewati batas spread argumen V8 (~124 ribu) sekaligus
    // menguji sisa potongan terakhir agar tidak ada byte yang terpotong.
    const isi = new Uint8Array(32768 * 8 + 7).map((_, i) => i % 256)
    const file = new File([isi], 'kamera.jpg', { type: 'image/jpeg' })

    const viaBuffer = await fileToDataUrl(file)
    // Stub Buffer agar jalur btoa yang dipakai browser benar-benar dieksekusi di Node.
    vi.stubGlobal('Buffer', undefined)
    const viaBtoa = await fileToDataUrl(file)

    expect(viaBtoa).toBe(viaBuffer)
  })
})
