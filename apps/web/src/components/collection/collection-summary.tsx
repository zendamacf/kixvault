import { Trans, useTranslation } from 'react-i18next';
import { PageSummary } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { useCountUp } from '@/lib/use-count-up';
import { formatCurrency } from '@/lib/utils';

type CollectionSummaryProps = {
  count?: number;
  totalSpend?: number;
  avgSpend?: number;
  totalMarketValue?: number | null;
  totalGainLoss?: number | null;
  /** Pairs whose value is the owner's own (no StockX price), and their combined value. */
  manualValueCount?: number;
  manualValueTotal?: number;
  /** Explains why the value is lower than the pair count suggests. Null with rep tracking off. */
  replicaCount?: number | null;
  isLoading?: boolean;
};

function Figure({ children }: { children?: React.ReactNode }) {
  return <strong className="font-semibold tabular-nums text-foreground">{children}</strong>;
}

/** One-sentence read on what the collection cost and what it is worth today. */
export function CollectionSummary(props: CollectionSummaryProps) {
  const { t } = useTranslation();

  if (props.isLoading) {
    return (
      <section aria-label={t('collection.summary.label')} className="space-y-3">
        <Skeleton className="h-9 w-full max-w-xl" />
        <Skeleton className="h-9 w-2/3 max-w-sm" />
      </section>
    );
  }

  if ((props.count ?? 0) === 0) {
    return null;
  }

  return <SummarySentence {...props} />;
}

// Split out so the count-up starts when the figures first appear, not while loading.
function SummarySentence({
  count = 0,
  totalSpend = 0,
  avgSpend = 0,
  totalMarketValue = null,
  totalGainLoss = null,
  manualValueCount = 0,
  manualValueTotal = 0,
  replicaCount = null,
}: CollectionSummaryProps) {
  const { t } = useTranslation();
  const worth = useCountUp(totalMarketValue ?? 0, 'collection-worth');
  const gain = useCountUp(Math.abs(totalGainLoss ?? 0), 'collection-gain');

  const gainClassName =
    totalGainLoss == null || totalGainLoss === 0
      ? 'text-muted-foreground'
      : totalGainLoss > 0
        ? 'text-gain'
        : 'text-loss';

  return (
    <section aria-label={t('collection.summary.label')} className="space-y-2">
      <PageSummary>
        <Trans
          i18nKey="collection.summary.pairs"
          count={count}
          components={{ figure: <Figure /> }}
        />
        {totalSpend > 0 ? (
          <Trans
            i18nKey="collection.summary.boughtFor"
            values={{ value: formatCurrency(totalSpend) }}
            components={{ figure: <Figure /> }}
          />
        ) : null}
        {totalMarketValue != null ? (
          <Trans
            i18nKey="collection.summary.worth"
            values={{ value: formatCurrency(worth) }}
            components={{ figure: <Figure /> }}
          />
        ) : (
          t('collection.summary.noWorth')
        )}
        {totalGainLoss != null ? (
          <span className={`${gainClassName} whitespace-nowrap`}>
            {' '}
            {totalGainLoss === 0 ? (
              t('collection.summary.breakEven')
            ) : (
              <Trans
                i18nKey={totalGainLoss > 0 ? 'collection.summary.up' : 'collection.summary.down'}
                values={{ amount: formatCurrency(gain) }}
                components={{ strong: <strong className="font-semibold" /> }}
              />
            )}
          </span>
        ) : null}
      </PageSummary>
      {avgSpend > 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('collection.summary.average', { value: formatCurrency(avgSpend) })}
        </p>
      ) : null}
      {manualValueCount > 0 ? (
        <p className="text-sm text-muted-foreground">
          {t('collection.summary.manualValues', {
            count: manualValueCount,
            value: formatCurrency(manualValueTotal),
          })}
        </p>
      ) : null}
      {replicaCount ? (
        <p className="text-sm text-muted-foreground">
          {t('collection.summary.replicas', { count: replicaCount })}
        </p>
      ) : null}
    </section>
  );
}
