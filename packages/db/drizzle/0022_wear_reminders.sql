ALTER TABLE "sneakers" ADD COLUMN "last_wear_reminder_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "wear_reminders_enabled" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "wear_reminder_days" integer DEFAULT 90 NOT NULL;