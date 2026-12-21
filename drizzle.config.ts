import { defineConfig } from 'drizzle-kit'
import 'dotenv/config'

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/lib/schema/*.ts',
  out: './drizzle',
  schemaFilter: ['public'],
  // Pagar tambahan jika tabel catatan migrasi dibuat di schema public (bukan drizzle).
  tablesFilter: ['*', '!__drizzle_migrations'],
  dbCredentials: { url: process.env.DATABASE_URL! },
})
