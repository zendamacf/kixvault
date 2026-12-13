ALTER TABLE "sneakers" ADD COLUMN "is_replica" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sneakers" ADD COLUMN "replica_batch" text;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "replicas_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "sneakers" drop column "search_vector";--> statement-breakpoint
ALTER TABLE "sneakers" ADD COLUMN "search_vector" "tsvector" GENERATED ALWAYS AS (setweight(to_tsvector('english', coalesce("sneakers"."brand", '')), 'A') ||
              setweight(to_tsvector('english', coalesce("sneakers"."model", '')), 'A') ||
              setweight(to_tsvector('english', coalesce("sneakers"."colorway", '')), 'B') ||
              setweight(to_tsvector('english', coalesce("sneakers"."nickname", '')), 'B') ||
              setweight(to_tsvector('simple', coalesce("sneakers"."sku", '')), 'A') ||
              setweight(to_tsvector('english', coalesce("sneakers"."notes", '')), 'C') ||
              setweight(to_tsvector('simple', coalesce("sneakers"."replica_batch", '')), 'C')) STORED NOT NULL;--> statement-breakpoint
CREATE INDEX "sneakers_search_vector_idx" ON "sneakers" USING gin ("search_vector");