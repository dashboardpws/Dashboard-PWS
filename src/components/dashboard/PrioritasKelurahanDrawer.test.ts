import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PrioritasKelurahanDrawer } from './PrioritasKelurahanDrawer'

describe('PrioritasKelurahanDrawer', () => {
  it('tetap membuka drawer dan menampilkan pesan kosong saat data kelurahan null', () => {
    const html = renderToStaticMarkup(
      createElement(PrioritasKelurahanDrawer, {
        kelurahan: 'MAYANGAN',
        data: null,
        onClose: () => {},
      }),
    )

    expect(html).toContain('role="dialog"')
    expect(html).toContain('aria-label="Prioritas Kelurahan Mayangan"')
    expect(html).toContain('Kelurahan Mayangan')
    expect(html).toContain('aria-label="Tutup"')
    expect(html).toContain('Belum ada Data Warga')
    expect(html).not.toContain('Total warga')
    expect(html).not.toContain('Komposisi prioritas')
  })
})
