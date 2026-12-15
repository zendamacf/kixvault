import type { MonthlySummaryResponse } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { gainLossClass, valueBridge } from '@/lib/summaries';
import { cn, formatCurrency, formatGainLoss } from '@/lib/utils';

function Row({
  label,
  value,
  emphasis = false,
  valueClassName,
}: {
  label: string;
  value: string;
  emphasis?: boolean;
  valueClassName?: string;
}) {
  return (
    <div
      className={cn(
        'flex items-baseline justify-between gap-4 border-t border-border py-2.5 text-sm first:border-t-0',
        emphasis && 'border-foreground/20 font-medium',
      )}
    >
      <dt className={emphasis ? undefined : 'text-muted-foreground'}>{label}</dt>
      <dd className={cn('font-heading text-lg font-semibold tabular-nums', valueClassName)}>
        {value}
      </dd>
    </div>
  );
}

/**
 * How the collection's value got from the start of the month to its end: price moves of pairs
 * you kept, pairs that came and pairs that left. Moves of the market are colored, moves of the
 * collection are not.
 */
export function ValueBridge({
  marketValue,
}: {
  marketValue: MonthlySummaryResponse['summary']['marketValue'];
}) {
  const { t } = useTranslation();
  const bridge = valueBridge(marketValue);

  return (
    <dl>
      <Row label={t('summaries.bridge.start')} value={formatCurrency(bridge.start)} />
      {bridge.priceChange !== null ? (
        <Row
          label={t('summaries.bridge.priceChange')}
          value={formatGainLoss(bridge.priceChange)}
          valueClassName={gainLossClass(bridge.priceChange)}
        />
      ) : null}
      {bridge.added !== null ? (
        <Row label={t('summaries.bridge.added')} value={formatGainLoss(bridge.added)} />
      ) : null}
      {bridge.retired !== null ? (
        <Row label={t('summaries.bridge.retired')} value={formatGainLoss(-bridge.retired)} />
      ) : null}
      {bridge.other !== 0 ? (
        <Row label={t('summaries.bridge.other')} value={formatGainLoss(bridge.other)} />
      ) : null}
      <Row emphasis label={t('summaries.bridge.end')} value={formatCurrency(bridge.end)} />
    </dl>
  );
}
