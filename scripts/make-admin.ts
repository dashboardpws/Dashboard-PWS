import 'dotenv/config'
import { stdin as input, stdout as output } from 'node:process'
import { eq } from 'drizzle-orm'
import { fasilitasKesehatan, users, validSession } from '@/lib/schema/schema'
import { validasiPasswordBaru } from '@/lib/auth/login-policy'
import { parseMakeAdminArgs } from '@/lib/auth/make-admin-args'
import { hashPassword } from '@/lib/auth/password.server'

function cetakBantuan(): void {
  console.log(`Penggunaan:
  pnpm make-admin <email> [--activate] [--password <sandi>]
  pnpm make-admin <email> --create [--nama "<Nama>"] [--faskes <id>] [--password <sandi>]
  pnpm make-admin <email> --revoke

Opsi:
  --create            Buat akun admin baru jika email belum terdaftar.
  --revoke            Cabut hak admin dan putus seluruh sesi aktif akun.
  --activate          Aktifkan kembali akun yang sebelumnya dinonaktifkan saat promosi.
  --nama <teks>       Nama tampilan akun (hanya bersama --create).
  --faskes <id>       Tautkan ke id fasilitas_kesehatan tertentu (opsional, hanya bersama --create).
  --password <sandi>  Atur kata sandi (minimal 8 karakter). Di terminal interaktif,
                      tinggalkan flag ini agar sandi diminta tersembunyi tanpa masuk riwayat shell.
  -h, --help          Tampilkan bantuan ini.`)
}

async function mintaPasswordInteraktif(): Promise<string> {
  if (!input.isTTY) {
    throw new Error(
      'Kata sandi wajib diisi lewat --password saat dijalankan di mode non-interaktif.',
    )
  }

  return await new Promise<string>((resolve, reject) => {
    output.write('Masukkan kata sandi (minimal 8 karakter): ')
    const rawSebelumnya = input.isRaw
    input.setRawMode(true)
    input.resume()

    let sandi = ''
    const cleanup = () => {
      input.off('data', onData)
      input.setRawMode(Boolean(rawSebelumnya))
      input.pause()
    }

    const onData = (chunk: Buffer) => {
      const teks = chunk.toString('utf8')
      for (const ch of teks) {
        if (ch === '\u0003') {
          cleanup()
          output.write('\n')
          reject(new Error('Dibatalkan oleh pengguna.'))
          return
        }
        if (ch === '\r' || ch === '\n') {
          cleanup()
          output.write('\n')
          resolve(sandi)
          return
        }
        if (ch === '\u007f' || ch === '\b') {
          sandi = sandi.slice(0, -1)
          continue
        }
        sandi += ch
      }
    }

    input.on('data', onData)
  })
}

async function main(): Promise<void> {
  const args = parseMakeAdminArgs(process.argv.slice(2))
  if (args.help) {
    cetakBantuan()
    return
  }

  const email = args.email!

  // Impor DB setelah validasi argumen agar --help dan galat CLI tidak butuh DATABASE_URL.
  const { db } = await import('@/lib/server/db.server')

  const [existing] = await db
    .select({
      id: users.id,
      nama: users.nama,
      email: users.email,
      isAdmin: users.isAdmin,
      aktif: users.aktif,
      passwordHash: users.passwordHash,
    })
    .from(users)
    .where(eq(users.email, email))
    .limit(1)

  if (args.revoke) {
    if (!existing) {
      throw new Error(`Akun dengan email "${email}" tidak ditemukan.`)
    }
    await db
      .update(users)
      .set({ isAdmin: false, updatedAt: new Date() })
      .where(eq(users.id, existing.id))
    await db.delete(validSession).where(eq(validSession.userId, existing.id))
    console.log(
      `✅ Hak admin dicabut untuk ${existing.nama} (${email}). Seluruh sesi aktif diputus.`,
    )
    return
  }

  if (args.create) {
    if (existing) {
      throw new Error(
        `Akun "${email}" sudah ada (${existing.nama}). Jalankan tanpa --create untuk menjadikannya admin.`,
      )
    }

    const nama = args.nama || email.split('@')[0] || 'Admin'
    const [duplikatNama] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.nama, nama))
      .limit(1)
    if (duplikatNama) {
      throw new Error(
        `Pengguna dengan nama "${nama}" sudah ada. Gunakan --nama yang berbeda.`,
      )
    }

    if (args.fasKesId !== null) {
      const [fas] = await db
        .select({ id: fasilitasKesehatan.id })
        .from(fasilitasKesehatan)
        .where(eq(fasilitasKesehatan.id, args.fasKesId))
        .limit(1)
      if (!fas) {
        throw new Error(
          `Fasilitas kesehatan dengan id ${args.fasKesId} tidak ditemukan.`,
        )
      }
    }

    const password = args.password ?? (await mintaPasswordInteraktif())
    const errPw = validasiPasswordBaru(password)
    if (errPw) throw new Error(errPw)

    const passwordHash = await hashPassword(password)

    const [inserted] = await db
      .insert(users)
      .values({
        nama,
        email,
        passwordHash,
        isAdmin: true,
        aktif: true,
        fasKesId: args.fasKesId,
      })
      .returning({ id: users.id, nama: users.nama, email: users.email })

    console.log(`✅ Akun admin dibuat: ${inserted!.nama} (${inserted!.email}).`)
    return
  }

  if (!existing) {
    throw new Error(
      `Akun dengan email "${email}" tidak ditemukan.\n` +
        `Untuk membuat akun admin baru, jalankan:\n` +
        `  pnpm make-admin ${email} --create --nama "Admin Puskesmas"`,
    )
  }

  let passwordHashBaru: string | undefined
  if (args.password !== null) {
    const errPw = validasiPasswordBaru(args.password)
    if (errPw) throw new Error(errPw)
    passwordHashBaru = await hashPassword(args.password)
  }

  await db
    .update(users)
    .set({
      isAdmin: true,
      ...(args.activate ? { aktif: true } : {}),
      ...(passwordHashBaru ? { passwordHash: passwordHashBaru } : {}),
      updatedAt: new Date(),
    })
    .where(eq(users.id, existing.id))

  if (passwordHashBaru) {
    await db.delete(validSession).where(eq(validSession.userId, existing.id))
  }

  if (!existing.aktif && !args.activate) {
    console.warn(
      `⚠️  Akun ${existing.nama} (${email}) saat ini nonaktif sehingga belum bisa login. Jalankan ulang dengan --activate jika ingin mengaktifkannya.`,
    )
  }
  if (!existing.passwordHash && !passwordHashBaru) {
    console.warn(
      `⚠️  ${existing.nama} (${email}) belum memiliki kata sandi. Atur lewat /kelola atau --password agar akun bisa login.`,
    )
  }
  console.log(`✅ ${existing.nama} (${email}) sekarang menjadi admin.`)
}

main()
  .then(() => process.exit(0))
  .catch((err: unknown) => {
    console.error('❌ Gagal:', err instanceof Error ? err.message : err)
    process.exit(1)
  })
