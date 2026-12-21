import { pgEnum } from 'drizzle-orm/pg-core'
import {
  AGAMA_VALUES,
  FAS_KES_VALUES,
  HUBUNGAN_KELUARGA_VALUES,
  JENIS_KELAMIN_VALUES,
  PEKERJAAN_VALUES,
  PENDIDIKAN_VALUES,
  STATUS_KAWIN_VALUES,
} from '@/lib/enum-values'

export {
  AGAMA_VALUES,
  FAS_KES_VALUES,
  HUBUNGAN_KELUARGA_VALUES,
  JENIS_KELAMIN_VALUES,
  PEKERJAAN_VALUES,
  PENDIDIKAN_VALUES,
  STATUS_KAWIN_VALUES,
}

export const statusKawinEnum = pgEnum('status_kawin', STATUS_KAWIN_VALUES)
export const jenisKelaminEnum = pgEnum('jenis_kelamin', JENIS_KELAMIN_VALUES)
export const hubunganKeluargaEnum = pgEnum(
  'hubungan_keluarga',
  HUBUNGAN_KELUARGA_VALUES,
)
export const pendidikanEnum = pgEnum('pendidikan', PENDIDIKAN_VALUES)
export const agama = pgEnum('agama', AGAMA_VALUES)
export const pekerjaan = pgEnum('pekerjaan', PEKERJAAN_VALUES)
// Tidak boleh dinamai 'fasilitas_kesehatan' karena bentrok dengan composite type implisit tabel Postgres.
export const fasKes = pgEnum('jenis_fas_kes', FAS_KES_VALUES)
export const formFieldType = pgEnum('form_field_type', [
  'text',
  'textarea',
  'number',
  'select',
  'radio',
  'checkbox',
  'date',
  'time',
  'image',
  'file',
  'group',
])

export const auditAction = pgEnum('audit_action', [
  'create',
  'read',
  'update',
  'delete',
  'publish',
  'login',
  'logout',
])
