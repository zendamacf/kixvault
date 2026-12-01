import { notifications, sneakers, sneakerWears, users } from '@kixvault/db';
import { type NotificationData, WEAR_REMINDER_BUNDLE_THRESHOLD } from '@kixvault/shared';
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { db } from './db';
import { todayUtc } from './wears';

export type DueWearReminder = {
  sneakerId: string;
  userId: string;
  brand: string;
  model: string;
  /** YYYY-MM-DD, or null when the pair was never worn. */
  lastWornOn: string | null;
};

type WearReminderNotification =
  | { userId: string; type: 'wear_reminder'; data: NotificationData<'wear_reminder'> }
  | {
      userId: string;
      type: 'wear_reminder_bundle';
      data: NotificationData<'wear_reminder_bundle'>;
    };

/**
 * Active pairs that are due a reminder. A pair is due when its most recent wear, reminder
 * and creation date are all at least the owner's reminder period ago. Each user's pairs come
 * out together, never-worn and least-recently-worn first.
 */
export async function findDueWearReminders(now = new Date()): Promise<DueWearReminder[]> {
  const lastWornOn = sql<string | null>`max(${sneakerWears.wornOn})::text`;

  return db
    .select({
      sneakerId: sneakers.id,
      userId: sneakers.userId,
      brand: sneakers.brand,
      model: sneakers.model,
      lastWornOn,
    })
    .from(sneakers)
    .innerJoin(users, eq(users.id, sneakers.userId))
    .leftJoin(sneakerWears, eq(sneakerWears.sneakerId, sneakers.id))
    .where(and(eq(users.wearRemindersEnabled, true), isNull(sneakers.departureType)))
    .groupBy(sneakers.id, users.wearReminderDays)
    .having(
      // GREATEST ignores nulls, so a pair with no wears and no reminder uses its creation date.
      sql`greatest(
        max(${sneakerWears.wornOn}),
        (${sneakers.lastWearReminderAt} at time zone 'UTC')::date,
        (${sneakers.createdAt} at time zone 'UTC')::date
      ) <= ${todayUtc(now)}::date - ${users.wearReminderDays}`,
    )
    .orderBy(
      asc(sneakers.userId),
      sql`max(${sneakerWears.wornOn}) asc nulls first`,
      asc(sneakers.createdAt),
    );
}

/**
 * One notification per due pair, or one bundle per user when more than
 * `WEAR_REMINDER_BUNDLE_THRESHOLD` of their pairs are due.
 */
export function buildWearReminderNotifications(
  reminders: DueWearReminder[],
): WearReminderNotification[] {
  const byUser = new Map<string, DueWearReminder[]>();

  for (const reminder of reminders) {
    const pairs = byUser.get(reminder.userId) ?? [];
    pairs.push(reminder);
    byUser.set(reminder.userId, pairs);
  }

  const result: WearReminderNotification[] = [];

  for (const [userId, pairs] of byUser) {
    if (pairs.length > WEAR_REMINDER_BUNDLE_THRESHOLD) {
      result.push({
        userId,
        type: 'wear_reminder_bundle',
        data: { sneakerIds: pairs.map((pair) => pair.sneakerId) },
      });
      continue;
    }

    for (const pair of pairs) {
      result.push({
        userId,
        type: 'wear_reminder',
        data: {
          sneakerId: pair.sneakerId,
          label: `${pair.brand} ${pair.model}`,
          lastWornOn: pair.lastWornOn,
        },
      });
    }
  }

  return result;
}

/** Sends due wear reminders and records when each pair was reminded. */
export async function runWearReminders(
  now = new Date(),
): Promise<{ notifications: number; pairs: number }> {
  const due = await findDueWearReminders(now);

  if (due.length === 0) {
    return { notifications: 0, pairs: 0 };
  }

  const values = buildWearReminderNotifications(due);

  await db.transaction(async (tx) => {
    await tx.insert(notifications).values(values.map((value) => ({ ...value, createdAt: now })));
    await tx
      .update(sneakers)
      // Keep updated_at: a reminder is not an edit to the pair.
      .set({ lastWearReminderAt: now, updatedAt: sql`${sneakers.updatedAt}` })
      .where(
        inArray(
          sneakers.id,
          due.map((reminder) => reminder.sneakerId),
        ),
      );
  });

  return { notifications: values.length, pairs: due.length };
}
