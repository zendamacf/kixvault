import { Cron } from 'croner';
import { env } from '../lib/env';
import { getStoredRates } from '../lib/exchange-rates';
import { logger } from '../lib/logger';
import { runMonthlySummaries } from '../lib/monthly-summary';
import { pruneOldNotifications } from '../lib/notifications';
import { runWearReminders } from '../lib/wear-reminders';
import { ratesAreStale, runExchangeRatesRefresh } from './exchange-rates-refresh';
import { runPricingRefresh } from './pricing-refresh';

async function refreshPricing() {
  try {
    logger.log('Running pricing refresh');
    const result = await runPricingRefresh();
    logger.log(JSON.stringify(result));
  } catch (error) {
    logger.error('Pricing refresh failed:', error);
  }
}

async function refreshExchangeRates() {
  try {
    logger.log('Running exchange rates refresh');
    const result = await runExchangeRatesRefresh();
    logger.log(JSON.stringify(result));
  } catch (error) {
    logger.error('Exchange rates refresh failed:', error);
  }
}

/** Daily at 05:00, after the default exchange-rate refresh. */
const NOTIFICATION_PRUNE_SCHEDULE = '0 5 * * *';

async function pruneNotifications() {
  try {
    const deleted = await pruneOldNotifications();
    logger.log(`Pruned ${deleted} old notifications`);
  } catch (error) {
    logger.error('Notification prune failed:', error);
  }
}

/** Daily at 05:15, after the notification prune. */
const WEAR_REMINDER_SCHEDULE = '15 5 * * *';

async function sendWearReminders() {
  try {
    const result = await runWearReminders();
    logger.log(`Sent ${result.notifications} wear reminders for ${result.pairs} pairs`);
  } catch (error) {
    logger.error('Wear reminders failed:', error);
  }
}

/** 06:00 on the 1st of each month: summarizes the month that just ended. */
const MONTHLY_SUMMARY_SCHEDULE = '0 6 1 * *';

async function saveMonthlySummaries() {
  try {
    const result = await runMonthlySummaries();
    logger.log(
      `Saved ${result.summaries} monthly summaries for ${result.users} users, ${result.notifications} notifications`,
    );
  } catch (error) {
    logger.error('Monthly summaries failed:', error);
  }
}

/** Starts the pricing, exchange-rate, notification-prune, wear-reminder and monthly-summary cron jobs. Returns a function that stops them. */
export function startScheduler(): () => void {
  logger.log(`Pricing scheduler started (schedule: ${env.jobSchedule})`);
  logger.log(`Exchange rates scheduler started (schedule: ${env.exchangeRatesSchedule})`);

  const jobs = [
    new Cron(env.jobSchedule, refreshPricing),
    new Cron(env.exchangeRatesSchedule, refreshExchangeRates),
    new Cron(NOTIFICATION_PRUNE_SCHEDULE, pruneNotifications),
    new Cron(WEAR_REMINDER_SCHEDULE, sendWearReminders),
    new Cron(MONTHLY_SUMMARY_SCHEDULE, saveMonthlySummaries),
  ];

  // Fill past months on first deploy, and catch up when the container was down on the 1st.
  void saveMonthlySummaries();

  // Populate rates on first boot instead of waiting for the next scheduled run.
  getStoredRates()
    .then(({ updatedAt }) => (ratesAreStale(updatedAt) ? refreshExchangeRates() : undefined))
    .catch((error) => logger.error('Exchange rates startup check failed:', error));

  return () => {
    for (const job of jobs) job.stop();
  };
}
