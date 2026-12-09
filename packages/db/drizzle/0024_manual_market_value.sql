ALTER TABLE "sneakers" ADD COLUMN "manual_market_value" numeric(10, 2);--> statement-breakpoint
ALTER TABLE "sneakers" ADD COLUMN "manual_market_value_set_at" timestamp with time zone;