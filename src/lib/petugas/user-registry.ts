export interface BarisPengguna {
  id: string
  nama: string
  phone: string | null
  aktif: boolean
  fasKesId: number
  fasKes: string
  kel: string
  kecamatan: string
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
