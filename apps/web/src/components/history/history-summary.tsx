import { Trans, useTranslation } from 'react-i18next';
import { PageSummary } from '@/components/layout/page-header';
import type { Sneaker } from '@/lib/queries';
import { useCountUp } from '@/lib/use-count-up';
import { formatCurrency } from '@/lib/utils';

function Figure({ children }: { children?: React.ReactNode }) {
  return <strong className="font-semibold tabular-nums text-foreground">{children}</strong>;
}

/** What has left the vault, what the sold pairs fetched, and the realized gain or loss. */
export function summarizeHistory(sneakers: Sneaker[]) {
  const sold = sneakers.filter((sneaker) => sneaker.departureType === 'sold');
  const withGain = sold.filter((sneaker) => sneaker.realizedGainLoss != null);

  return {
    count: sneakers.length,
    soldCount: sold.length,
    soldTotal: sold.reduce((sum, sneaker) => sum + (sneaker.salePrice ?? 0), 0),
    realizedGainLoss:
      withGain.length > 0
        ? withGain.reduce((sum, sneaker) => sum + (sneaker.realizedGainLoss ?? 0), 0)
        : null,
  };
}

export function HistorySummary({ sneakers }: { sneakers: Sneaker[] }) {
  const { t } = useTranslation();
  const { count, soldCount, soldTotal, realizedGainLoss } = summarizeHistory(sneakers);
  const soldFigure = useCountUp(soldTotal, 'history-sold');
  const gainFigure = useCountUp(Math.abs(realizedGainLoss ?? 0), 'history-gain');

  const gainClassName =
    realizedGainLoss == null || realizedGainLoss === 0
      ? 'text-muted-foreground'
      : realizedGainLoss > 0
        ? 'text-gain'
        : 'text-loss';

  return (
    <section aria-label={t('history.summaryLabel')}>
      <PageSummary>
        <Trans i18nKey="history.pairs" count={count} components={{ figure: <Figure /> }} />
        {soldCount > 0 ? (
          <Trans
            i18nKey="history.soldFor"
            values={{ count: soldCount, value: formatCurrency(soldFigure) }}
            components={{ figure: <Figure /> }}
          />
        ) : (
          t('history.noSales')
        )}
        {realizedGainLoss != null ? (
          <span className={gainClassName}>
            {' '}
            {realizedGainLoss === 0 ? (
              t('history.realizedEven')
            ) : (
              <Trans
                i18nKey={realizedGainLoss > 0 ? 'history.realizedUp' : 'history.realizedDown'}
                values={{ amount: formatCurrency(gainFigure) }}
                components={{ strong: <strong className="font-semibold" /> }}
              />
            )}
          </span>
        ) : null}
      </PageSummary>
    </section>
  );
}
