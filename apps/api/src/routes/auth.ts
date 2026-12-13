import { zValidator } from '@hono/zod-validator';
import { users } from '@kixvault/db';
import {
  EMAIL_NOT_VERIFIED_CODE,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from '@kixvault/shared';
import { Hono } from 'hono';
import { generateIdFromEntropySize } from 'lucia';
import { recordAuditEvent } from '../lib/audit';
import { lucia } from '../lib/auth';
import { getRequestClientIp } from '../lib/client-ip';
import { db } from '../lib/db';
import { isEmailEnabled } from '../lib/email/config';
import {
  consumeVerificationToken,
  createVerificationToken,
  issueVerificationToken,
  sendVerificationEmail,
} from '../lib/email-verification';
import { env } from '../lib/env';
import { createNotification } from '../lib/notifications';
import {
  consumePasswordResetToken,
  createPasswordResetToken,
  sendPasswordResetEmail,
} from '../lib/password-reset';
import { getRateLimitStore } from '../lib/rate-limit-store';
import { userEmailEquals } from '../lib/user-email';
import {
  authRateLimit,
  FORGOT_PASSWORD_MAX_PER_EMAIL,
  FORGOT_PASSWORD_WINDOW_MS,
  forgotPasswordRateLimit,
  resendVerificationRateLimit,
  resetPasswordRateLimit,
} from '../middleware/auth-rate-limit';
import { sessionMiddleware } from '../middleware/session';
import type { ApiEnv } from '../types';

export const authRoutes = new Hono<ApiEnv>()
  .use(sessionMiddleware)
  .get('/config', (c) => c.json({ signupsEnabled: env.signupsEnabled }))
  .post('/register', authRateLimit, zValidator('json', registerSchema), async (c) => {
    if (!env.signupsEnabled) {
      return c.json({ error: 'Signups are disabled' }, 403);
    }

    const { email, password } = c.req.valid('json');

    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(userEmailEquals(email));

    if (existingUser) {
      return c.json({ error: 'Email already in use' }, 409);
    }

    const userId = generateIdFromEntropySize(10);
    const passwordHash = await Bun.password.hash(password, { algorithm: 'argon2id' });

    // Without email configured nobody can be verified, so accounts are trusted as before.
    const requiresVerification = isEmailEnabled();

    await db.insert(users).values({
      id: userId,
      email,
      passwordHash,
      emailVerifiedAt: requiresVerification ? null : new Date(),
    });

    await recordAuditEvent({
      userId,
      action: 'auth.register',
      ip: getRequestClientIp(c),
    });
    await createNotification(userId, 'welcome', {});

    if (requiresVerification) {
      // No session until the address is confirmed. Sending never throws: the user can resend.
      const token = await issueVerificationToken(userId);
      await sendVerificationEmail(email, token, c.get('locale'));

      return c.json({ requiresVerification: true as const, user: { id: userId, email } }, 201);
    }

    const session = await lucia.createSession(userId, {});
    const sessionCookie = lucia.createSessionCookie(session.id);

    return c.json({ requiresVerification: false as const, user: { id: userId, email } }, 201, {
      'Set-Cookie': sessionCookie.serialize(),
    });
  })
  .post('/login', authRateLimit, zValidator('json', loginSchema), async (c) => {
    const { email, password } = c.req.valid('json');

    const [user] = await db.select().from(users).where(userEmailEquals(email));

    if (!user) {
      return c.json({ error: 'Invalid email or password' }, 401);
    }

    const validPassword = await Bun.password.verify(password, user.passwordHash);

    if (!validPassword) {
      return c.json({ error: 'Invalid email or password' }, 401);
    }

    if (!user.emailVerifiedAt && isEmailEnabled()) {
      return c.json(
        { error: 'Confirm your email address to sign in', code: EMAIL_NOT_VERIFIED_CODE },
        403,
      );
    }

    const session = await lucia.createSession(user.id, {});
    const sessionCookie = lucia.createSessionCookie(session.id);

    await recordAuditEvent({
      userId: user.id,
      action: 'auth.login',
      ip: getRequestClientIp(c),
    });

    return c.json({ user: { id: user.id, email: user.email } }, 200, {
      'Set-Cookie': sessionCookie.serialize(),
    });
  })
  .post('/verify-email', authRateLimit, zValidator('json', verifyEmailSchema), async (c) => {
    const { token } = c.req.valid('json');
    const userId = await consumeVerificationToken(token);

    if (!userId) {
      return c.json({ error: 'This verification link is invalid or has expired' }, 400);
    }

    await recordAuditEvent({
      userId,
      action: 'auth.email_verified',
      ip: getRequestClientIp(c),
    });

    // Does not sign the user in: they sign in with their password.
    return c.json({ message: 'Email confirmed. You can now sign in.' }, 200);
  })
  .post(
    '/resend-verification',
    resendVerificationRateLimit,
    zValidator('json', resendVerificationSchema),
    async (c) => {
      if (!isEmailEnabled()) {
        return c.json({ error: 'Email verification is not enabled' }, 503);
      }

      const { email } = c.req.valid('json');
      // Per-address cap, answered like any other request so it does not reveal the account.
      const decision = await getRateLimitStore().consume(
        `auth:resend-verification:email:${email}`,
        FORGOT_PASSWORD_MAX_PER_EMAIL,
        FORGOT_PASSWORD_WINDOW_MS,
      );
      const token = decision.allowed ? await createVerificationToken(email) : null;

      if (token) {
        // Not awaited, so response time does not show whether the account exists.
        void sendVerificationEmail(email, token, c.get('locale'));
      }

      // Same answer for unknown, verified and throttled accounts.
      return c.json(
        { message: 'If that account needs confirming, a new link is on its way.' },
        200,
      );
    },
  )
  .post(
    '/forgot-password',
    forgotPasswordRateLimit,
    zValidator('json', forgotPasswordSchema),
    async (c) => {
      if (!isEmailEnabled()) {
        return c.json({ error: 'Password recovery is not enabled' }, 503);
      }

      const { email } = c.req.valid('json');
      const generic = {
        message: 'If an account exists for that email, a reset link is on its way.',
      };

      // Per-address cap, so one inbox cannot be flooded from many IPs. Over the cap we answer
      // exactly as for any other request, which keeps the response independent of the account.
      const decision = await getRateLimitStore().consume(
        `auth:forgot-password:email:${email}`,
        FORGOT_PASSWORD_MAX_PER_EMAIL,
        FORGOT_PASSWORD_WINDOW_MS,
      );

      if (decision.allowed) {
        const token = await createPasswordResetToken(email);

        if (token) {
          // Not awaited, so response time does not show whether the account exists.
          void sendPasswordResetEmail(email, token, c.get('locale'));
        }
      }

      return c.json(generic, 200);
    },
  )
  .post(
    '/reset-password',
    resetPasswordRateLimit,
    zValidator('json', resetPasswordSchema),
    async (c) => {
      const { token, password } = c.req.valid('json');
      const passwordHash = await Bun.password.hash(password, { algorithm: 'argon2id' });
      const userId = await consumePasswordResetToken(token, passwordHash);

      if (!userId) {
        return c.json({ error: 'This reset link is invalid or has expired' }, 400);
      }

      // A reset means the old password may be compromised, so end every existing session.
      await lucia.invalidateUserSessions(userId);

      await recordAuditEvent({
        userId,
        action: 'auth.password_reset',
        ip: getRequestClientIp(c),
      });

      // Does not sign the user in: they sign in with the new password.
      return c.json({ message: 'Password updated. You can now sign in.' }, 200);
    },
  )
  .post('/logout', async (c) => {
    const session = c.get('session');
    const user = c.get('user');

    if (user) {
      await recordAuditEvent({
        userId: user.id,
        action: 'auth.logout',
        ip: getRequestClientIp(c),
      });
    }

    if (session) {
      await lucia.invalidateSession(session.id);
    }

    const sessionCookie = lucia.createBlankSessionCookie();

    return c.json({ success: true }, 200, { 'Set-Cookie': sessionCookie.serialize() });
  })
  .get('/me', async (c) => {
    const user = c.get('user');

    if (!user) {
      return c.json({ user: null });
    }

    return c.json({
      user: {
        id: user.id,
        email: user.email,
        currency: user.currency,
        wearRemindersEnabled: user.wearRemindersEnabled,
        wearReminderDays: user.wearReminderDays,
        monthlySummaryEnabled: user.monthlySummaryEnabled,
        replicasEnabled: user.replicasEnabled,
      },
    });
  });
