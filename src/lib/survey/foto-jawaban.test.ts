import { describe, expect, it } from 'vitest'
import { MAX_FOTO } from '@/lib/constants'
import {
  daftarFotoJawaban,
  nilaiFotoUntukDb,
  tambahFotoJawaban,
} from './foto-jawaban'

function jpg(name: string, size: number): File {
  return new File([new Uint8Array(size)], name, { type: 'image/jpeg' })
}

describe('daftarFotoJawaban', () => {
  it('menyaring entri tidak valid dan membatasi sesuai kuota', () => {
    expect(daftarFotoJawaban('form/a.jpg')).toEqual([])
    expect(
      daftarFotoJawaban([
        { name: 'a.jpg', dataUrl: 'data:image/jpeg;base64,AAA' },
        { name: 'b.jpg', path: 'form/b.jpg', url: 'https://x.test/b' },
        { name: 'kosong' },
        42,
        null,
      ]),
    ).toEqual([
      { name: 'a.jpg', dataUrl: 'data:image/jpeg;base64,AAA' },
      { name: 'b.jpg', path: 'form/b.jpg', url: 'https://x.test/b' },
    ])

    const semua = Array.from({ length: MAX_FOTO + 3 }, (_, i) => ({
      name: `${i}.jpg`,
      path: `form/${i}.jpg`,
    }))
    expect(daftarFotoJawaban(semua)).toHaveLength(MAX_FOTO)
  })
})

describe('tambahFotoJawaban', () => {
  it('menambah foto valid sebagai dataUrl dan memotong nama >200 karakter', async () => {
    const { fotos, skipped } = await tambahFotoJawaban(
      [],
      [jpg(`${'a'.repeat(210)}.jpg`, 100)],
    )
    expect(skipped).toBe(0)
    expect(fotos).toHaveLength(1)
    expect(fotos[0]?.name).toHaveLength(200)
    expect(fotos[0]?.dataUrl?.startsWith('data:image/jpeg;base64,')).toBe(true)
  })

  it('melewati bukan-gambar, file >2MB, dan melebihi kuota termasuk yang sudah ada', async () => {
    const txt = new File(['halo'], 'a.txt', { type: 'text/plain' })
    const besar = jpg('besar.jpg', 2 * 1024 * 1024 + 1)
    expect(await tambahFotoJawaban([], [txt, besar])).toEqual({
      fotos: [],
      skipped: 2,
    })

    const existing = Array.from({ length: MAX_FOTO }, (_, i) => ({
      name: `${i}.jpg`,
      path: `form/${i}.jpg`,
    }))
    const penuh = await tambahFotoJawaban(existing, [jpg('baru.jpg', 100)])
    expect(penuh.fotos).toHaveLength(MAX_FOTO)
    expect(penuh.skipped).toBe(1)
  })
})

describe('nilaiFotoUntukDb', () => {
  it('hanya menyimpan name dan path serta membuang foto yang belum diunggah', () => {
    expect(
      nilaiFotoUntukDb([
        {
          name: 'a.jpg',
          path: 'form/a.jpg',
          dataUrl: 'data:image/jpeg;base64,AAA',
          url: 'https://x.test/a.jpg',
        },
        {
          name: 'belum.jpg',
          dataUrl: 'data:image/jpeg;base64,BBB',
        },
      ]),
    ).toEqual([{ name: 'a.jpg', path: 'form/a.jpg' }])
  })
})
