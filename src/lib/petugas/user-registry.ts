export interface BarisPengguna {
  id: string
  nama: string
  email: string | null
  hasPassword: boolean
  isAdmin: boolean
  phone: string | null
  aktif: boolean
  fasKesId: number | null
  fasKes: string | null
  kel: string | null
  kecamatan: string | null
}

export interface OpsiFasilitas {
  id: number
  nama: string
  kel: string
  kecamatan: string
  tipe: string
}

export interface OpsiPetugas {
  id: string
  nama: string
  fasKes: string
}
