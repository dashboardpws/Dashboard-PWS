ALTER TABLE "data_warga_import" RENAME TO "warga_sasaran_import";--> statement-breakpoint
ALTER TABLE "data_warga" RENAME TO "warga_sudah_diperiksa";--> statement-breakpoint
ALTER TABLE "cron_notifikasi_terkirim" ENABLE ROW LEVEL SECURITY;