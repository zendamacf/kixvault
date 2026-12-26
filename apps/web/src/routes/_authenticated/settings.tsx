import {
  SUPPORTED_CURRENCIES,
  type UpdateSettingsInput,
  WEAR_REMINDER_DEFAULT_DAYS,
  WEAR_REMINDER_MAX_DAYS,
  WEAR_REMINDER_MIN_DAYS,
} from '@kixvault/shared';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { ExportCsvButton } from '@/components/collection/export-csv-button';
import { BackLink } from '@/components/layout/back-link';
import { LocationSettings } from '@/components/locations/location-settings';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { api, parseApiError } from '@/lib/api';
import { exchangeRatesQueryOptions, sessionQueryOptions, statsQueryOptions } from '@/lib/queries';
import { formatDate } from '@/lib/utils';

export const Route = createFileRoute('/_authenticated/settings')({
  component: SettingsPage,
});

function SettingsPage() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { data: session } = useQuery(sessionQueryOptions);
  const { data: rates } = useQuery(exchangeRatesQueryOptions);
  const { data: stats } = useQuery(statsQueryOptions);
  const currency = session?.user?.currency ?? 'USD';
  const available = SUPPORTED_CURRENCIES.filter((code) => code === 'USD' || rates?.rates[code]);
  const displayNames = new Intl.DisplayNames(i18n.language, { type: 'currency' });

  const mutation = useMutation({
    mutationFn: async (next: (typeof SUPPORTED_CURRENCIES)[number]) => {
      const response = await api.api.settings.$patch({ json: { currency: next } });

      if (!response.ok) {
        throw new Error(await parseApiError(response, t('settingsPage.saveError')));
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries();
      toast.success(t('settingsPage.saved'));
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div className="space-y-4">
        <BackLink to="/">{t('settingsPage.back')}</BackLink>
        <div className="space-y-1">
          <h1 className="font-heading text-4xl font-semibold tracking-tight">
            {t('settingsPage.title')}
          </h1>
          <p className="text-muted-foreground">{t('settingsPage.description')}</p>
        </div>
      </div>

      <section className="space-y-4 rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6">
        <div className="space-y-1">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            {t('settingsPage.currencyTitle')}
          </h2>
          <p className="text-sm text-muted-foreground">{t('settingsPage.currencyDescription')}</p>
        </div>

        <div className="max-w-sm space-y-2">
          <Label htmlFor="currency">{t('settingsPage.currencyLabel')}</Label>
          <Select
            value={currency}
            onValueChange={(value) => mutation.mutate(value as (typeof available)[number])}
            disabled={mutation.isPending}
          >
            <SelectTrigger id="currency" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {available.map((code) => (
                <SelectItem key={code} value={code}>
                  {code} · {displayNames.of(code) ?? code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <p className="text-sm text-muted-foreground">
          {rates?.updatedAt
            ? t('settingsPage.ratesUpdated', { date: formatDate(rates.updatedAt) })
            : t('settingsPage.ratesUnavailable')}
        </p>
      </section>

      <LocationSettings />

      <NotificationSettings />

      <ReplicaSettings />

      <section className="space-y-4 rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6">
        <div className="space-y-1">
          <h2 className="font-heading text-2xl font-semibold tracking-tight">
            {t('settingsPage.exportTitle')}
          </h2>
          <p className="text-sm text-muted-foreground">{t('settingsPage.exportDescription')}</p>
        </div>

        <ExportCsvButton disabled={stats?.stats.count === 0} />
      </section>
    </div>
  );
}

/** The Notifications section: wear reminders and the monthly summary. */
function NotificationSettings() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: session } = useQuery(sessionQueryOptions);
  const enabled = session?.user?.wearRemindersEnabled ?? true;
  const savedDays = session?.user?.wearReminderDays ?? WEAR_REMINDER_DEFAULT_DAYS;
  const [days, setDays] = useState(String(savedDays));

  useEffect(() => setDays(String(savedDays)), [savedDays]);

  const mutation = useMutation({
    mutationFn: async (json: UpdateSettingsInput) => {
      const response = await api.api.settings.$patch({ json });

      if (!response.ok) {
        throw new Error(await parseApiError(response, t('settingsPage.remindersSaveError')));
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: sessionQueryOptions.queryKey });
      toast.success(t('settingsPage.remindersSaved'));
    },
    onError: (error) => {
      setDays(String(savedDays));
      toast.error(error.message);
    },
  });

  const parsedDays = Number(days);
  const daysValid =
    Number.isInteger(parsedDays) &&
    parsedDays >= WEAR_REMINDER_MIN_DAYS &&
    parsedDays <= WEAR_REMINDER_MAX_DAYS;

  function saveDays() {
    if (!daysValid) {
      setDays(String(savedDays));
      return;
    }

    if (parsedDays !== savedDays) {
      mutation.mutate({ wearReminderDays: parsedDays });
    }
  }

  return (
    <section className="space-y-4 rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6">
      <div className="space-y-1">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          {t('settingsPage.notificationsTitle')}
        </h2>
        <p className="text-sm text-muted-foreground">
          {t('settingsPage.notificationsDescription')}
        </p>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <Label htmlFor="wear-reminders">{t('settingsPage.wearRemindersLabel')}</Label>
          <p id="wear-reminders-description" className="text-sm text-muted-foreground">
            {t('settingsPage.wearRemindersDescription')}
          </p>
        </div>
        <Switch
          id="wear-reminders"
          aria-describedby="wear-reminders-description"
          checked={enabled}
          onCheckedChange={(checked) => mutation.mutate({ wearRemindersEnabled: checked })}
          disabled={mutation.isPending}
        />
      </div>

      <div className="max-w-sm space-y-2">
        <Label htmlFor="wear-reminder-days">{t('settingsPage.wearReminderDaysLabel')}</Label>
        <Input
          id="wear-reminder-days"
          type="number"
          inputMode="numeric"
          min={WEAR_REMINDER_MIN_DAYS}
          max={WEAR_REMINDER_MAX_DAYS}
          step={1}
          aria-describedby="wear-reminder-days-hint"
          aria-invalid={!daysValid}
          value={days}
          onChange={(event) => setDays(event.target.value)}
          onBlur={saveDays}
          onKeyDown={(event) => {
            if (event.key === 'Enter') saveDays();
          }}
          disabled={!enabled || mutation.isPending}
        />
        <p id="wear-reminder-days-hint" className="text-sm text-muted-foreground">
          {t('settingsPage.wearReminderDaysHint', {
            min: WEAR_REMINDER_MIN_DAYS,
            max: WEAR_REMINDER_MAX_DAYS,
          })}
        </p>
      </div>

      <MonthlySummarySetting />
    </section>
  );
}

function MonthlySummarySetting() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: session } = useQuery(sessionQueryOptions);
  const enabled = session?.user?.monthlySummaryEnabled ?? true;

  const mutation = useMutation({
    mutationFn: async (monthlySummaryEnabled: boolean) => {
      const response = await api.api.settings.$patch({ json: { monthlySummaryEnabled } });

      if (!response.ok) {
        throw new Error(await parseApiError(response, t('settingsPage.monthlySummarySaveError')));
      }
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: sessionQueryOptions.queryKey });
      toast.success(t('settingsPage.monthlySummarySaved'));
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <div className="flex items-start justify-between gap-4 border-t border-border pt-4">
      <div className="space-y-1">
        <Label htmlFor="monthly-summary">{t('settingsPage.monthlySummaryLabel')}</Label>
        <p id="monthly-summary-description" className="text-sm text-muted-foreground">
          {t('settingsPage.monthlySummaryDescription')}
        </p>
      </div>
      <Switch
        id="monthly-summary"
        aria-describedby="monthly-summary-description"
        checked={enabled}
        onCheckedChange={(checked) => mutation.mutate(checked)}
        disabled={mutation.isPending}
      />
    </div>
  );
}

/** The Reps section: shows or hides the features for recording reps. */
function ReplicaSettings() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const { data: session } = useQuery(sessionQueryOptions);
  const enabled = session?.user?.replicasEnabled ?? false;

  const mutation = useMutation({
    mutationFn: async (replicasEnabled: boolean) => {
      const response = await api.api.settings.$patch({ json: { replicasEnabled } });

      if (!response.ok) {
        throw new Error(await parseApiError(response, t('settingsPage.replicasSaveError')));
      }
    },
    onSuccess: async () => {
      // Stats and analytics only include rep counts while the setting is on.
      await queryClient.invalidateQueries();
      toast.success(t('settingsPage.replicasSaved'));
    },
    onError: (error) => toast.error(error.message),
  });

  return (
    <section className="space-y-4 rounded-2xl bg-card p-5 ring-1 ring-border sm:p-6">
      <div className="space-y-1">
        <h2 className="font-heading text-2xl font-semibold tracking-tight">
          {t('settingsPage.replicasTitle')}
        </h2>
        <p className="text-sm text-muted-foreground">{t('settingsPage.replicasDescription')}</p>
      </div>

      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1">
          <Label htmlFor="replicas-enabled">{t('settingsPage.replicasLabel')}</Label>
          <p id="replicas-enabled-description" className="text-sm text-muted-foreground">
            {t('settingsPage.replicasHint')}
          </p>
        </div>
        <Switch
          id="replicas-enabled"
          aria-describedby="replicas-enabled-description"
          checked={enabled}
          onCheckedChange={(checked) => mutation.mutate(checked)}
          disabled={mutation.isPending}
        />
      </div>
    </section>
  );
}
