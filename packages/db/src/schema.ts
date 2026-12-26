import { relations, type SQL, sql } from 'drizzle-orm';
import {
  type AnyPgColumn,
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';
import { tsvector } from './custom-types';

export const sneakerConditions = ['deadstock', 'lightly_worn', 'worn', 'beat'] as const;
export type SneakerCondition = (typeof sneakerConditions)[number];

export const sneakerConditionEnum = pgEnum('sneaker_condition', sneakerConditions);

export const departureTypes = ['sold', 'donated', 'gifted', 'traded', 'lost', 'other'] as const;
export type DepartureType = (typeof departureTypes)[number];

export const departureTypeEnum = pgEnum('departure_type', departureTypes);

/** The US size scale a size is in: men's (the default), women's, or youth (grade school). */
export const sizeSystems = ['mens', 'womens', 'youth'] as const;
export type SizeSystem = (typeof sizeSystems)[number];

export const sizeSystemEnum = pgEnum('size_system', sizeSystems);

export const users = pgTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  /** Display currency (ISO 4217). Stored amounts are always USD. */
  currency: text('currency').notNull().default('USD'),
  /** Null until the owner proves they control the address by following an emailed link. */
  emailVerifiedAt: timestamp('email_verified_at', { withTimezone: true, mode: 'date' }),
  /** When true, the daily job reminds the user about pairs not worn for `wearReminderDays`. */
  wearRemindersEnabled: boolean('wear_reminders_enabled').notNull().default(true),
  wearReminderDays: integer('wear_reminder_days').notNull().default(90),
  /** When true, a notification links to each new monthly summary. Summaries are saved either way. */
  monthlySummaryEnabled: boolean('monthly_summary_enabled').notNull().default(true),
  /** Off by default, so owners who don't own reps never see rep controls. */
  replicasEnabled: boolean('replicas_enabled').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
});

export const emailVerificationTokens = pgTable(
  'email_verification_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** SHA-256 of the emailed token. The raw token is never stored. */
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [index('email_verification_tokens_user_id_idx').on(table.userId)],
);

export const passwordResetTokens = pgTable(
  'password_reset_tokens',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** SHA-256 of the emailed token. The raw token is never stored. */
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [index('password_reset_tokens_user_id_idx').on(table.userId)],
);

export const sessions = pgTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
});

/** A place where the owner stores pairs, for example `Hall closet`. */
export const locations = pgTable(
  'locations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    uniqueIndex('locations_user_id_name_unique').on(table.userId, sql`lower(${table.name})`),
  ],
);

export const sneakers = pgTable(
  'sneakers',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    brand: text('brand').notNull(),
    model: text('model').notNull(),
    colorway: text('colorway'),
    size: numeric('size', { precision: 4, scale: 1 }).notNull(),
    sizeSystem: sizeSystemEnum('size_system').notNull().default('mens'),
    condition: sneakerConditionEnum('condition').notNull(),
    purchasePrice: numeric('purchase_price', { precision: 10, scale: 2 }),
    purchaseDate: date('purchase_date', { mode: 'date' }),
    notes: text('notes'),
    sku: text('sku'),
    catalogSource: text('catalog_source'),
    catalogId: text('catalog_id'),
    nickname: text('nickname'),
    releaseDate: date('release_date', { mode: 'date' }),
    description: text('description'),
    /** Set when the pair left the vault. Null means the pair is still in the collection. */
    departureType: departureTypeEnum('departure_type'),
    departedOn: date('departed_on', { mode: 'date' }),
    /** Only for sold and traded pairs. */
    salePrice: numeric('sale_price', { precision: 10, scale: 2 }),
    departureNotes: text('departure_notes'),
    /** The owner's own value in USD, used when the catalog has no market price for the pair. */
    manualMarketValue: numeric('manual_market_value', { precision: 10, scale: 2 }),
    manualMarketValueSetAt: timestamp('manual_market_value_set_at', {
      withTimezone: true,
      mode: 'date',
    }),
    /** A rep never has a market value, so it cannot borrow the price of the pair it copies. */
    isReplica: boolean('is_replica').notNull().default(false),
    /** Collectors tell reps of the same pair apart by factory batch, for example `LJR`. */
    replicaBatch: text('replica_batch'),
    /** Where the pair is stored. Null means no location, and is always null for a retired pair. */
    locationId: uuid('location_id').references(() => locations.id, { onDelete: 'set null' }),
    /** When the daily job last sent a wear reminder for this pair. */
    lastWearReminderAt: timestamp('last_wear_reminder_at', { withTimezone: true, mode: 'date' }),
    searchVector: tsvector('search_vector')
      .notNull()
      .generatedAlwaysAs(
        (): SQL =>
          sql`setweight(to_tsvector('english', coalesce(${sneakers.brand}, '')), 'A') ||
              setweight(to_tsvector('english', coalesce(${sneakers.model}, '')), 'A') ||
              setweight(to_tsvector('english', coalesce(${sneakers.colorway}, '')), 'B') ||
              setweight(to_tsvector('english', coalesce(${sneakers.nickname}, '')), 'B') ||
              setweight(to_tsvector('simple', coalesce(${sneakers.sku}, '')), 'A') ||
              setweight(to_tsvector('english', coalesce(${sneakers.notes}, '')), 'C') ||
              setweight(to_tsvector('simple', coalesce(${sneakers.replicaBatch}, '')), 'C')`,
      ),
    primaryImageId: uuid('primary_image_id').references((): AnyPgColumn => sneakerImages.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('sneakers_search_vector_idx').using('gin', table.searchVector),
    uniqueIndex('sneakers_primary_image_id_unique').on(table.primaryImageId),
    index('sneakers_user_id_departure_type_idx').on(table.userId, table.departureType),
    index('sneakers_location_id_idx').on(table.locationId),
  ],
);

export const auditEvents = pgTable(
  'audit_events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    action: text('action').notNull(),
    resourceType: text('resource_type'),
    resourceId: text('resource_id'),
    metadata: jsonb('metadata').$type<Record<string, string | number | boolean | null>>(),
    ip: text('ip'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [index('audit_events_user_id_created_at_idx').on(table.userId, table.createdAt)],
);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: text('type').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull().default({}),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    readAt: timestamp('read_at', { withTimezone: true, mode: 'date' }),
  },
  (table) => [
    index('notifications_user_id_created_at_idx').on(table.userId, table.createdAt),
    index('notifications_created_at_idx').on(table.createdAt),
  ],
);

/**
 * One saved summary of a user's collection for one calendar month (UTC). The job fills
 * past months once and adds each new month on the 1st. `data` follows the shared
 * `monthlySummaryDataSchema` for its `version`.
 */
export const monthlySummaries = pgTable(
  'monthly_summaries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    /** First day of the month. */
    month: date('month', { mode: 'string' }).notNull(),
    version: integer('version').notNull(),
    data: jsonb('data').$type<Record<string, unknown>>().notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex('monthly_summaries_user_id_month_unique').on(table.userId, table.month)],
);

export const sneakerWears = pgTable(
  'sneaker_wears',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    sneakerId: uuid('sneaker_id')
      .notNull()
      .references(() => sneakers.id, { onDelete: 'cascade' }),
    wornOn: date('worn_on', { mode: 'string' }).notNull(),
    /** True when this wear moved a deadstock pair to lightly worn. */
    autoConditionChange: boolean('auto_condition_change').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [
    unique('sneaker_wears_sneaker_id_worn_on_unique').on(table.sneakerId, table.wornOn),
    index('sneaker_wears_user_id_worn_on_idx').on(table.userId, table.wornOn),
  ],
);

export const wishlistPriorities = ['low', 'medium', 'high'] as const;
export type WishlistPriority = (typeof wishlistPriorities)[number];

export const wishlistPriorityEnum = pgEnum('wishlist_priority', wishlistPriorities);

export const wishlistItems = pgTable(
  'wishlist_items',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    brand: text('brand').notNull(),
    model: text('model').notNull(),
    colorway: text('colorway'),
    targetSize: numeric('target_size', { precision: 4, scale: 1 }),
    targetSizeSystem: sizeSystemEnum('target_size_system').notNull().default('mens'),
    priority: wishlistPriorityEnum('priority').notNull().default('medium'),
    notes: text('notes'),
    sku: text('sku'),
    catalogSource: text('catalog_source'),
    catalogId: text('catalog_id'),
    nickname: text('nickname'),
    releaseDate: date('release_date', { mode: 'date' }),
    description: text('description'),
    imageUrl: text('image_url'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('wishlist_items_user_id_idx').on(table.userId)],
);

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(sessions),
  sneakers: many(sneakers),
  locations: many(locations),
  auditEvents: many(auditEvents),
  notifications: many(notifications),
  monthlySummaries: many(monthlySummaries),
  wishlistItems: many(wishlistItems),
  sneakerWears: many(sneakerWears),
  emailVerificationTokens: many(emailVerificationTokens),
  passwordResetTokens: many(passwordResetTokens),
}));

export const emailVerificationTokensRelations = relations(emailVerificationTokens, ({ one }) => ({
  user: one(users, {
    fields: [emailVerificationTokens.userId],
    references: [users.id],
  }),
}));

export const passwordResetTokensRelations = relations(passwordResetTokens, ({ one }) => ({
  user: one(users, {
    fields: [passwordResetTokens.userId],
    references: [users.id],
  }),
}));

export const wishlistItemsRelations = relations(wishlistItems, ({ one }) => ({
  user: one(users, {
    fields: [wishlistItems.userId],
    references: [users.id],
  }),
}));

export const auditEventsRelations = relations(auditEvents, ({ one }) => ({
  user: one(users, {
    fields: [auditEvents.userId],
    references: [users.id],
  }),
}));

export const monthlySummariesRelations = relations(monthlySummaries, ({ one }) => ({
  user: one(users, {
    fields: [monthlySummaries.userId],
    references: [users.id],
  }),
}));

export const notificationsRelations = relations(notifications, ({ one }) => ({
  user: one(users, {
    fields: [notifications.userId],
    references: [users.id],
  }),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const sneakerImageFetchStatuses = ['pending', 'ready', 'failed'] as const;
export type SneakerImageFetchStatus = (typeof sneakerImageFetchStatuses)[number];

export const sneakerImageFetchStatusEnum = pgEnum(
  'sneaker_image_fetch_status',
  sneakerImageFetchStatuses,
);

export const sneakerImages = pgTable(
  'sneaker_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sneakerId: uuid('sneaker_id')
      .notNull()
      .references(() => sneakers.id, { onDelete: 'cascade' }),
    sourceUrl: text('source_url').notNull(),
    storagePath: text('storage_path'),
    fetchStatus: sneakerImageFetchStatusEnum('fetch_status').notNull().default('pending'),
    fetchError: text('fetch_error'),
    fetchedAt: timestamp('fetched_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [
    index('sneaker_images_sneaker_id_idx').on(table.sneakerId),
    uniqueIndex('sneaker_images_sneaker_id_unique').on(table.sneakerId),
  ],
);

export const sneakerGallery360Images = pgTable(
  'sneaker_gallery_360_images',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sneakerId: uuid('sneaker_id')
      .notNull()
      .references(() => sneakers.id, { onDelete: 'cascade' }),
    sourceUrl: text('source_url').notNull(),
    storagePath: text('storage_path'),
    fetchStatus: sneakerImageFetchStatusEnum('fetch_status').notNull().default('pending'),
    fetchError: text('fetch_error'),
    fetchedAt: timestamp('fetched_at', { withTimezone: true, mode: 'date' }),
    sortOrder: integer('sort_order').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' }).notNull().defaultNow(),
  },
  (table) => [
    index('sneaker_gallery_360_images_sneaker_id_idx').on(table.sneakerId),
    uniqueIndex('sneaker_gallery_360_images_sneaker_id_sort_order_unique').on(
      table.sneakerId,
      table.sortOrder,
    ),
  ],
);

export const locationsRelations = relations(locations, ({ one, many }) => ({
  user: one(users, {
    fields: [locations.userId],
    references: [users.id],
  }),
  sneakers: many(sneakers),
}));

export const sneakersRelations = relations(sneakers, ({ one, many }) => ({
  user: one(users, {
    fields: [sneakers.userId],
    references: [users.id],
  }),
  primaryImage: one(sneakerImages, {
    fields: [sneakers.primaryImageId],
    references: [sneakerImages.id],
  }),
  location: one(locations, {
    fields: [sneakers.locationId],
    references: [locations.id],
  }),
  gallery360Images: many(sneakerGallery360Images),
  wears: many(sneakerWears),
}));

export const sneakerWearsRelations = relations(sneakerWears, ({ one }) => ({
  user: one(users, {
    fields: [sneakerWears.userId],
    references: [users.id],
  }),
  sneaker: one(sneakers, {
    fields: [sneakerWears.sneakerId],
    references: [sneakers.id],
  }),
}));

export const sneakerImagesRelations = relations(sneakerImages, ({ one }) => ({
  sneaker: one(sneakers, {
    fields: [sneakerImages.sneakerId],
    references: [sneakers.id],
  }),
}));

export const sneakerGallery360ImagesRelations = relations(sneakerGallery360Images, ({ one }) => ({
  sneaker: one(sneakers, {
    fields: [sneakerGallery360Images.sneakerId],
    references: [sneakers.id],
  }),
}));

export type CatalogVariantPrice = {
  size: string;
  sizeType: string | null;
  /** Missing on rows cached before size systems; the size and size type give it then. */
  sizeSystem?: SizeSystem | null;
  price: number;
  variantId: string | null;
};

export const catalogProductCache = pgTable(
  'catalog_product_cache',
  {
    catalogSource: text('catalog_source').notNull(),
    catalogId: text('catalog_id').notNull(),
    sku: text('sku').notNull(),
    variantPrices: jsonb('variant_prices').$type<CatalogVariantPrice[]>().notNull(),
    fetchedAt: timestamp('fetched_at', { withTimezone: true, mode: 'date' }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.catalogSource, table.catalogId] })],
);

export const catalogMarketPrices = pgTable(
  'catalog_market_prices',
  {
    catalogSource: text('catalog_source').notNull(),
    sku: text('sku').notNull(),
    size: numeric('size', { precision: 4, scale: 1 }).notNull(),
    sizeSystem: sizeSystemEnum('size_system').notNull().default('mens'),
    price: numeric('price', { precision: 10, scale: 2 }).notNull(),
    currency: text('currency').notNull().default('USD'),
    pricedAt: timestamp('priced_at', { withTimezone: true, mode: 'date' }).notNull(),
    variantId: text('variant_id'),
  },
  (table) => [
    primaryKey({ columns: [table.catalogSource, table.sku, table.size, table.sizeSystem] }),
  ],
);

export const priceSnapshots = pgTable(
  'price_snapshots',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    catalogSource: text('catalog_source').notNull(),
    sku: text('sku').notNull(),
    size: numeric('size', { precision: 4, scale: 1 }).notNull(),
    sizeSystem: sizeSystemEnum('size_system').notNull().default('mens'),
    snapshotDate: date('snapshot_date', { mode: 'date' }).notNull(),
    price: numeric('price', { precision: 10, scale: 2 }).notNull(),
    currency: text('currency').notNull().default('USD'),
  },
  (table) => [
    unique('price_snapshots_catalog_source_sku_size_system_snapshot_date_unique').on(
      table.catalogSource,
      table.sku,
      table.size,
      table.sizeSystem,
      table.snapshotDate,
    ),
  ],
);

export const pricingRefreshStatuses = ['running', 'completed', 'failed'] as const;
export type PricingRefreshStatus = (typeof pricingRefreshStatuses)[number];

export const pricingRefreshStatusEnum = pgEnum('pricing_refresh_status', pricingRefreshStatuses);

export const pricingRefreshRuns = pgTable('pricing_refresh_runs', {
  id: uuid('id').defaultRandom().primaryKey(),
  startedAt: timestamp('started_at', { withTimezone: true, mode: 'date' }).notNull(),
  completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' }),
  status: pricingRefreshStatusEnum('status').notNull(),
  productsRefreshed: integer('products_refreshed'),
});

/** Units of `currency` per 1 USD, refreshed daily from Open Exchange Rates. */
export const exchangeRates = pgTable('exchange_rates', {
  currency: text('currency').primaryKey(),
  rate: numeric('rate', { precision: 18, scale: 8 }).notNull(),
  fetchedAt: timestamp('fetched_at', { withTimezone: true, mode: 'date' }).notNull(),
});
