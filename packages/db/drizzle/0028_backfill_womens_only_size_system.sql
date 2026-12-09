-- Women's-only releases (every cached StockX variant is a women's size) were priced and pictured
-- as plain sizes before size systems existed: their "8W" was stored as 8. Move those prices,
-- snapshots, pairs and grails onto women's sizes so they keep matching.
CREATE TEMPORARY TABLE "womens_only_products" AS
SELECT DISTINCT "catalog_source", "sku"
FROM "catalog_product_cache" AS "cache"
WHERE jsonb_array_length("cache"."variant_prices") > 0
  AND NOT EXISTS (
    SELECT 1
    FROM jsonb_array_elements("cache"."variant_prices") AS "variant"
    WHERE lower(coalesce("variant"->>'sizeType', '')) <> 'us w'
      AND "variant"->>'size' !~* 'W$'
  );--> statement-breakpoint
UPDATE "catalog_market_prices" SET "size_system" = 'womens'
WHERE ("catalog_source", "sku") IN (SELECT "catalog_source", "sku" FROM "womens_only_products");--> statement-breakpoint
UPDATE "price_snapshots" SET "size_system" = 'womens'
WHERE ("catalog_source", "sku") IN (SELECT "catalog_source", "sku" FROM "womens_only_products");--> statement-breakpoint
UPDATE "sneakers" SET "size_system" = 'womens'
WHERE ("catalog_source", "sku") IN (SELECT "catalog_source", "sku" FROM "womens_only_products");--> statement-breakpoint
UPDATE "wishlist_items" SET "target_size_system" = 'womens'
WHERE ("catalog_source", "sku") IN (SELECT "catalog_source", "sku" FROM "womens_only_products");--> statement-breakpoint
DROP TABLE "womens_only_products";
