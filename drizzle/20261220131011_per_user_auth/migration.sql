CREATE TABLE "login_attempts" (
	"kunci" varchar(64) PRIMARY KEY,
	"gagal_berturut" integer DEFAULT 0 NOT NULL,
	"terkunci_sampai" timestamp with time zone,
	"terakhir_gagal" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "login_attempts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE IF EXISTS "pin_attempts";--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email" varchar(255);--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "password_hash" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_admin" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Sesi PIN global lama tidak punya pemilik akun, jadi dibersihkan sebelum user_id NOT NULL dipasang.
DELETE FROM "valid_session";--> statement-breakpoint
ALTER TABLE "valid_session" ADD COLUMN "user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "fasKesId" DROP NOT NULL;--> statement-breakpoint
CREATE INDEX "login_attempts_terakhir_gagal_idx" ON "login_attempts" ("terakhir_gagal");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_unique" ON "users" ("email");--> statement-breakpoint
CREATE INDEX "valid_session_user_id_idx" ON "valid_session" ("user_id");--> statement-breakpoint
CREATE INDEX "valid_session_expires_at_idx" ON "valid_session" ("expiresAt");--> statement-breakpoint
ALTER TABLE "valid_session" ADD CONSTRAINT "valid_session_user_id_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_email_lowercase_check" CHECK ((email IS NULL OR email = lower(btrim(email))));