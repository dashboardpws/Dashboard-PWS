import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { PrioritasKelurahanDrawer } from './PrioritasKelurahanDrawer'

// PrioritasAktifToggle mengimpor server-fns yang menarik db.server di Node tanpa transform TanStack Start.
vi.mock('@/lib/api/server-fns', () => ({
  listPrioritasProgram: vi.fn(),
  simpanPrioritasProgram: vi.fn(),
  setPrioritasProgramAktif: vi.fn(),
}))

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
