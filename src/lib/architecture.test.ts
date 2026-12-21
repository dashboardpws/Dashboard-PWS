import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')

function walkFiles(dir: string): string[] {
  const out: string[] = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) out.push(...walkFiles(full))
    else out.push(full)
  }
  return out
}

function rel(filePath: string): string {
  return path.relative(ROOT, filePath).split(path.sep).join('/')
}

describe('Kontrak batas keamanan dan arsitektur', () => {
  const routeFiles = walkFiles(path.join(ROOT, 'src/routes'))

  it('setiap route terproteksi memasang requireAuth atau requireAdmin pada beforeLoad', () => {
    const publicOrSpecial = new Set([
      'src/routes/__root.tsx',
      'src/routes/login.tsx',
      'src/routes/cron.notifikasi.tsx',
      // Route lama tanpa guard sebelum audit ini.
      'src/routes/form-designer.tsx',
    ])

    const missing = routeFiles
      .map(rel)
      .filter((f) => !publicOrSpecial.has(f))
      .filter((f) => {
        const content = fs.readFileSync(path.join(ROOT, f), 'utf8')
        return !/\bbeforeLoad\s*:[\s\S]*?\b(?:requireAuth|requireAdmin)\b/.test(
          content,
        )
      })

    expect(missing).toEqual([])
  })

  it('setiap route /kelola* wajib memakai requireAdmin', () => {
    const kelolaRoutes = routeFiles
      .map(rel)
      .filter((f) => /^src\/routes\/kelola([._/]|$)/.test(f))
    expect(kelolaRoutes.length).toBeGreaterThanOrEqual(2)

    const offenders = kelolaRoutes.filter((f) => {
      const content = fs.readFileSync(path.join(ROOT, f), 'utf8')
      return !/\bbeforeLoad\s*:[\s\S]*?\brequireAdmin\b/.test(content)
    })
    expect(offenders).toEqual([])
  })

  it('tidak ada API route server.handlers selain cron.notifikasi.tsx', () => {
    const allowed = new Set(['src/routes/cron.notifikasi.tsx'])
    const offenders = routeFiles
      .map(rel)
      .filter((f) => !allowed.has(f))
      .filter((f) => {
        const content = fs.readFileSync(path.join(ROOT, f), 'utf8')
        return /\bserver\s*:\s*\{[\s\S]*?\bhandlers\s*:/.test(content)
      })

    expect(offenders).toEqual([])
  })

  it('setiap file route terdaftar di src/routeTree.gen.ts (pnpm generate-routes sinkron)', () => {
    const routeTree = fs.readFileSync(
      path.join(ROOT, 'src/routeTree.gen.ts'),
      'utf8',
    )
    const missing = routeFiles
      .map(rel)
      .filter((f) => f !== 'src/routes/__root.tsx')
      .filter((f) => {
        const base = f
          .replace(/^src\/routes\//, './routes/')
          .replace(/\.tsx?$/, '')
        return !routeTree.includes(`'${base}'`)
      })

    expect(missing).toEqual([])
  })

  it('semua createServerFn selain auth publik memakai middleware sesi dan method eksplisit', () => {
    const publicFns = new Set([
      'emailLogin',
      'getSessionToken',
      'logoutSession',
    ])
    const adminOnlyFns = new Set([
      'listUserRegistry',
      'saveUserRegistry',
      'setUserRegistryAktif',
      'simpanPrioritasProgram',
      'setPrioritasProgramAktif',
      'simpanFasilitas',
      'hapusFasilitas',
      'listFormBuilder',
      'ambilEditorForm',
      'daftarVersiBuilder',
      'daftarJenisField',
      'buatFormBuilder',
      'buatDraftBuilder',
      'terbitkanVersiBuilder',
      'ringkasanHapusDraftBuilder',
      'hapusDraftBuilder',
      'ringkasanHapusFormBuilder',
      'hapusFormBuilder',
      'buildFormBuilder',
    ])
    const content = fs.readFileSync(
      path.join(ROOT, 'src/lib/api/server-fns.ts'),
      'utf8',
    )
    const matches = [
      ...content.matchAll(
        /export const (\w+)\s*=\s*createServerFn\(([\s\S]*?)(?=\nexport |\n\/\/ ----|$)/g,
      ),
    ]

    expect(matches.length).toBeGreaterThan(0)

    const matchedNames = new Set<string>()
    const missingAuth: string[] = []
    const missingAdminAuth: string[] = []
    const missingMethod: string[] = []

    for (const [, name, body] of matches) {
      if (!name || !body) continue
      matchedNames.add(name)
      if (!/method:\s*['"](GET|POST)['"]/.test(body)) {
        missingMethod.push(name)
      }
      if (adminOnlyFns.has(name)) {
        if (!body.includes('.middleware([authAdminSession])')) {
          missingAdminAuth.push(name)
        }
      } else if (
        !publicFns.has(name) &&
        !body.includes('.middleware([authSessionToken])') &&
        !body.includes('.middleware([authAdminSession])')
      ) {
        missingAuth.push(name)
      }
    }

    const unmatchedAdminFns = [...adminOnlyFns].filter(
      (name) => !matchedNames.has(name),
    )

    expect(unmatchedAdminFns).toEqual([])
    expect(missingMethod).toEqual([])
    expect(missingAuth).toEqual([])
    expect(missingAdminAuth).toEqual([])
  })

  it('src/lib/server/ hanya berisi *.server.ts, *.server.test.ts, atau *.d.ts', () => {
    // Aturan ESLint memblokir impor client berdasarkan pola **/*.server.ts,
    // sehingga file tanpa akhiran .server.ts di sini bisa lolos ke bundle client.
    const serverFiles = walkFiles(path.join(ROOT, 'src/lib/server')).map(rel)
    const offenders = serverFiles.filter(
      (f) =>
        !f.endsWith('.server.ts') &&
        !f.endsWith('.server.test.ts') &&
        !f.endsWith('.d.ts'),
    )

    expect(offenders).toEqual([])
  })
})
