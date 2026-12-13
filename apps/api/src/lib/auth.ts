import { sessions, users } from '@kixvault/db';
import { DrizzlePostgreSQLAdapter } from '@lucia-auth/adapter-drizzle';
import { Lucia, TimeSpan } from 'lucia';
import { db } from './db';
import { env } from './env';

const adapter = new DrizzlePostgreSQLAdapter(db, sessions, users);

export const lucia = new Lucia(adapter, {
  sessionExpiresIn: new TimeSpan(30, 'd'),
  sessionCookie: {
    attributes: {
      secure: env.isProduction,
      sameSite: 'lax',
    },
  },
  getUserAttributes: (attributes) => ({
    email: attributes.email,
    currency: attributes.currency,
    wearRemindersEnabled: attributes.wearRemindersEnabled,
    wearReminderDays: attributes.wearReminderDays,
    monthlySummaryEnabled: attributes.monthlySummaryEnabled,
    replicasEnabled: attributes.replicasEnabled,
  }),
});

declare module 'lucia' {
  interface Register {
    Lucia: typeof lucia;
    DatabaseUserAttributes: {
      email: string;
      currency: string;
      wearRemindersEnabled: boolean;
      wearReminderDays: number;
      monthlySummaryEnabled: boolean;
      replicasEnabled: boolean;
    };
  }
}
