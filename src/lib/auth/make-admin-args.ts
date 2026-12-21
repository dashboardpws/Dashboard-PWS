import { isValidEmail, normalkanEmail } from './login-policy'

export interface MakeAdminArgs {
  help: boolean
  email: string | null
  create: boolean
  revoke: boolean
  activate: boolean
  nama: string | null
  password: string | null
  fasKesId: number | null
}

export function parseMakeAdminArgs(argv: string[]): MakeAdminArgs {
  const args: MakeAdminArgs = {
    help: false,
    email: null,
    create: false,
    revoke: false,
    activate: false,
    nama: null,
    password: null,
    fasKesId: null,
  }

  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i]!
    if (token === '-h' || token === '--help') {
      args.help = true
      continue
    }
    if (token === '--create') {
      args.create = true
      continue
    }
    if (token === '--revoke') {
      args.revoke = true
      continue
    }
    if (token === '--activate') {
      args.activate = true
      continue
    }

    const ambilNilai = (namaFlag: string): string => {
      const eqIdx = token.indexOf('=')
      if (eqIdx !== -1) return token.slice(eqIdx + 1)
      const next = argv[i + 1]
      if (next === undefined) {
        throw new Error(`Opsi ${namaFlag} membutuhkan nilai.`)
      }
      i += 1
      return next
    }

    if (token === '--nama' || token.startsWith('--nama=')) {
      args.nama = ambilNilai('--nama').trim()
      continue
    }
    if (token === '--password' || token.startsWith('--password=')) {
      args.password = ambilNilai('--password')
      continue
    }
    if (token === '--faskes' || token.startsWith('--faskes=')) {
      const mentah = ambilNilai('--faskes').trim()
      const angka = Number(mentah)
      if (!Number.isInteger(angka) || angka <= 0) {
        throw new Error(
          `Nilai --faskes harus bilangan bulat positif: "${mentah}"`,
        )
      }
      args.fasKesId = angka
      continue
    }

    if (token.startsWith('-')) {
      throw new Error(`Opsi tidak dikenal: ${token}`)
    }
    if (args.email !== null) {
      throw new Error(`Argumen email ganda: "${token}"`)
    }
    args.email = token
  }

  if (args.help) return args

  if (args.create && args.revoke) {
    throw new Error('Opsi --create dan --revoke tidak bisa digabung.')
  }
  if (
    args.revoke &&
    (args.password !== null ||
      args.nama !== null ||
      args.fasKesId !== null ||
      args.activate)
  ) {
    throw new Error(
      'Opsi --revoke tidak bisa digabung dengan --password, --nama, --faskes, atau --activate.',
    )
  }
  if (
    !args.create &&
    !args.revoke &&
    (args.nama !== null || args.fasKesId !== null)
  ) {
    throw new Error('Opsi --nama dan --faskes hanya berlaku bersama --create.')
  }

  if (!args.email) {
    throw new Error('Email wajib diberikan.')
  }

  const emailNorm = normalkanEmail(args.email)
  if (!isValidEmail(emailNorm)) {
    throw new Error(`Format email tidak valid: "${args.email}"`)
  }
  args.email = emailNorm

  return args
}
