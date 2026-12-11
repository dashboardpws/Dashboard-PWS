/**
 * Bentuk data registry kader yang aman dipakai client.
 *
 * File ini tidak boleh mengimpor database, server function, atau modul
 * `*.server.ts`. Kredensial rahasia (`passwordHash`) tidak pernah dikirim ke
 * client — hanya `email` yang ditampilkan di halaman /kelola.
 */

/** Bentuk baris `users` yang sudah digabung dengan nama fasilitas dan wilayah. */
export interface BarisPengguna {
  id: string
  nama: string
  email: string | null
  phone: string | null
  aktif: boolean
  fasKesId: number
  /** Nama fasilitas, mis. "Melati 1". */
  fasKes: string
  /** `wilayah_kerja.kelurahan`, mis. "Trajeng". */
  kel: string
  kecamatan: string
}

/** Fasilitas yang bisa dipilih di form kader, urut nama. */
export interface OpsiFasilitas {
  id: number
  nama: string
  kel: string
  kecamatan: string
  tipe: string
}

/** Opsi untuk dropdown "petugas" di form pencatatan. */
export interface OpsiPetugas {
  id: string
  nama: string
  fasKes: string
}
