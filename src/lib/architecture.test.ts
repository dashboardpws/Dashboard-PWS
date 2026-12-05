import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

/**
 * Kontrak arsitektur yang sebelumnya hanya ditulis sebagai prosa di AGENTS.md,
 * CONTRIBUTING.md, dan DATABASE_SCHEMA.md.
 *
 * Setiap aturan yang bisa diperiksa secara mekanis dipindahkan ke sini atau ke
 * eslint.config.js agar pelanggaran gagal di CI, bukan bergantung pada ingatan
 * agen atau reviewer.
 */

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

describe('Kontrak arsitektur repo', () => {
  const srcFiles = walkFiles(path.join(ROOT, 'src'))
  const routeFiles = walkFiles(path.join(ROOT, 'src/routes'))

  it('setiap route terproteksi memakai guard requireAuth', () => {
    const publicOrSpecial = new Set([
      'src/routes/__root.tsx',
      'src/routes/pin.tsx',
      'src/routes/cron.notifikasi.tsx',
      // Route lama tanpa guard sebelum audit ini.
      'src/routes/form-designer.tsx',
    ])

    const missing = routeFiles
      .map(rel)
      .filter((f) => !publicOrSpecial.has(f))
      .filter((f) => {
        const content = fs.readFileSync(path.join(ROOT, f), 'utf8')
        return !content.includes('requireAuth')
      })

    expect(missing).toEqual([])
  })

  it('tidak ada API route server.handlers selain cron.notifikasi.tsx', () => {
    const allowed = new Set(['src/routes/cron.notifikasi.tsx'])
    const offenders = routeFiles
      .map(rel)
      .filter((f) => !allowed.has(f))
      .filter((f) => {
        const content = fs.readFileSync(path.join(ROOT, f), 'utf8')
        return /\bhandlers\s*:/.test(content)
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

  it('semua createServerFn selain auth publik memakai middleware authSessionToken dan method eksplisit', () => {
    const publicFns = new Set(['pinLogin', 'getSessionToken', 'logoutSession'])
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

    const missingAuth: string[] = []
    const missingMethod: string[] = []

    for (const [, name, body] of matches) {
      if (!name || !body) continue
      if (!/method:\s*['"](GET|POST)['"]/.test(body)) {
        missingMethod.push(name)
      }
      if (
        !publicFns.has(name) &&
        !body.includes('.middleware([authSessionToken])')
      ) {
        missingAuth.push(name)
      }
    }

    expect(missingMethod).toEqual([])
    expect(missingAuth).toEqual([])
  })

  it('tidak ada requireAdmin di mana pun dalam src/', () => {
    const offenders = srcFiles
      .map(rel)
      .filter((f) => f !== 'src/lib/architecture.test.ts')
      .filter((f) =>
        fs.readFileSync(path.join(ROOT, f), 'utf8').includes('requireAdmin'),
      )

    expect(offenders).toEqual([])
  })

  it('src/lib/server/ hanya berisi *.server.ts, *.server.test.ts, atau *.d.ts', () => {
    const serverFiles = walkFiles(path.join(ROOT, 'src/lib/server')).map(rel)
    const offenders = serverFiles.filter(
      (f) =>
        !f.endsWith('.server.ts') &&
        !f.endsWith('.server.test.ts') &&
        !f.endsWith('.d.ts'),
    )

    expect(offenders).toEqual([])
  })

  it('db.server.ts hanya diimpor (nilai) dari *.server.ts dan scripts/', () => {
    const offenders = srcFiles
      .map(rel)
      .filter(
        (f) =>
          !f.endsWith('.server.ts') &&
          !f.endsWith('.server.test.ts') &&
          f !== 'src/lib/architecture.test.ts',
      )
      .filter((f) => {
        const lines = fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n')
        return lines.some(
          (line) =>
            /^\s*import\s+(?!type\b)/.test(line) &&
            /from\s+['"][^'"]*db\.server(\.ts)?['"]/.test(line),
        )
      })

    expect(offenders).toEqual([])
  })

  it('tidak ada literal hex warna ad-hoc di components/ atau routes/', () => {
    // Hanya meta theme-color browser yang membutuhkan string hex mentah.
    const allowlist = new Set([
      'src/routes/__root.tsx',
      'src/components/ui/ThemeToggle.tsx',
    ])

    const offenders: string[] = []
    for (const f of srcFiles.map(rel)) {
      if (!f.startsWith('src/components/') && !f.startsWith('src/routes/')) {
        continue
      }
      if (allowlist.has(f)) continue
      const content = fs.readFileSync(path.join(ROOT, f), 'utf8')
      if (/#[0-9a-fA-F]{3,8}\b/.test(content)) {
        offenders.push(f)
      }
    }

    expect(offenders).toEqual([])
  })

  it('client tidak membaca sesi atau token auth dari localStorage', () => {
    const offenders = srcFiles
      .map(rel)
      .filter((f) => f !== 'src/lib/architecture.test.ts')
      .filter((f) => {
        const content = fs.readFileSync(path.join(ROOT, f), 'utf8')
        return /localStorage\.(get|set|remove)Item\([^)]*(session|token|pin)/i.test(
          content,
        )
      })

    expect(offenders).toEqual([])
  })

  it('skrip uji/smoke yang menulis DB wajib memanggil pastikanDatabaseUji()', () => {
    const scripts = walkFiles(path.join(ROOT, 'scripts')).map(rel)
    const nonTestDbScripts = new Set([
      'scripts/check-template-parity.mts',
      'scripts/smoke-notifikasi.mts',
      'scripts/seed.ts',
      'scripts/seed-reference.ts',
      'scripts/seed-form-defaults.ts',
      'scripts/terapkan-migrasi-manual.mts',
    ])

    const offenders = scripts
      .filter((f) => !nonTestDbScripts.has(f))
      .filter((f) => {
        const content = fs.readFileSync(path.join(ROOT, f), 'utf8')
        return !content.includes('pastikanDatabaseUji')
      })

    expect(offenders).toEqual([])
  })

  it('drizzle.config.ts menjaga glob ./src/lib/schema/*.ts dan schemaFilter public', () => {
    const content = fs.readFileSync(
      path.join(ROOT, 'drizzle.config.ts'),
      'utf8',
    )
    expect(content).toContain("schema: './src/lib/schema/*.ts'")
    expect(content).toContain("schemaFilter: ['public']")
  })

  it('setiap route dengan loader menyediakan pendingComponent', () => {
    // Ditambahkan dari temuan berulang eval ablasi: route dengan loader tanpa
    // pendingComponent membuat layar kosong di HP kader saat koneksi lambat.
    const legacyAllowlist = new Set(['src/routes/kunjungan-rumah_.$id.tsx'])
    const offenders = routeFiles
      .map(rel)
      .filter((f) => !legacyAllowlist.has(f))
      .filter((f) => {
        const content = fs.readFileSync(path.join(ROOT, f), 'utf8')
        return (
          /^\s+loader\s*:/m.test(content) &&
          !content.includes('pendingComponent')
        )
      })

    expect(offenders).toEqual([])
  })

  it('tidak ada duplikasi pass-through mentah listKunjunganRumahRecords() di server-fns.ts', () => {
    // Ditambahkan dari temuan berulang eval ablasi (4/9 replika): endpoint baru
    // tidak boleh menduplikasi listKunjunganRumah dengan mengirim record mentah
    // tanpa sanitasi/ringkasan ke client HP.
    const content = fs.readFileSync(
      path.join(ROOT, 'src/lib/api/server-fns.ts'),
      'utf8',
    )
    const matches = [
      ...content.matchAll(
        /export const (\w+)\s*=\s*createServerFn\(([\s\S]*?)(?=\nexport |\n\/\/ ----|$)/g,
      ),
    ]
    const rawPassThroughs = matches
      .filter(([, name, body]) => {
        if (!name || !body || name === 'listKunjunganRumah') return false
        return /handler\(\s*async\s*\(\)\s*=>\s*(?:await\s+)?listKunjunganRumahRecords\(\)\s*\)/.test(
          body,
        )
      })
      .map(([, name]) => name)

    expect(rawPassThroughs).toEqual([])
  })
})
