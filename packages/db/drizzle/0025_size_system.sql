CREATE TYPE "public"."size_system" AS ENUM('mens', 'womens', 'youth');--> statement-breakpoint
ALTER TABLE "sneakers" ADD COLUMN "size_system" "size_system" DEFAULT 'mens' NOT NULL;--> statement-breakpoint
ALTER TABLE "wishlist_items" ADD COLUMN "target_size_system" "size_system" DEFAULT 'mens' NOT NULL;