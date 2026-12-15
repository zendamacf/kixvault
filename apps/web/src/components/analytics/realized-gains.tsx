import type { RealizedSummary } from '@kixvault/shared';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatDepartureDate } from '@/lib/departure';
import { cn, formatCurrency, formatGainLoss } from '@/lib/utils';

/** Realized gain or loss on sold pairs, with one row per sale. Kept apart from unrealized value. */
export function RealizedGains({ realized }: { realized: RealizedSummary }) {
  const { t } = useTranslation();
  const { totalGainLoss, soldCount, sales } = realized;
  const pricedCount = sales.filter((sale) => sale.gainLoss != null).length;
  const unpricedCount = soldCount - pricedCount;
  const soldTotal = sales.reduce((sum, sale) => sum + sale.salePrice, 0);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        {totalGainLoss != null ? (
          <>
            <p
              className={cn(
                'font-heading text-4xl font-semibold tracking-tight',
                totalGainLoss > 0 && 'text-gain',
                totalGainLoss < 0 && 'text-loss',
              )}
            >
              {totalGainLoss === 0
                ? t('analytics.realized.breakEven')
                : formatGainLoss(totalGainLoss)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('analytics.realized.gainFrom', { count: pricedCount })}
            </p>
          </>
        ) : (
          <>
            <p className="font-heading text-4xl font-semibold tracking-tight">
              {formatCurrency(soldTotal)}
            </p>
            <p className="text-sm text-muted-foreground">
              {t('analytics.realized.soldFor', { count: soldCount })}
            </p>
          </>
        )}
        {unpricedCount > 0 ? (
          <p className="text-sm text-muted-foreground">
            {t('analytics.realized.noCostNote', { count: unpricedCount })}
          </p>
        ) : null}
      </div>

      <ul aria-label={t('analytics.realized.listLabel')} className="divide-y divide-border">
        {sales.map((sale) => (
          <li
            key={sale.sneakerId}
            className="flex items-baseline justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
          >
            <div className="min-w-0">
              <Link
                to="/sneakers/$sneakerId"
                params={{ sneakerId: sale.sneakerId }}
                search={{ from: 'analytics' }}
                className="block truncate rounded-sm text-sm font-medium outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring"
              >
                {sale.name}
              </Link>
              <p className="text-xs text-muted-foreground">
                {sale.purchasePrice != null
                  ? t('analytics.realized.rowDetail', {
                      date: formatDepartureDate(sale.departedOn),
                      sold: formatCurrency(sale.salePrice),
                      paid: formatCurrency(sale.purchasePrice),
                    })
                  : t('analytics.realized.rowDetailNoCost', {
                      date: formatDepartureDate(sale.departedOn),
                      sold: formatCurrency(sale.salePrice),
                    })}
              </p>
            </div>
            {sale.gainLoss != null ? (
              <span
                className={cn(
                  'shrink-0 text-sm font-medium tabular-nums',
                  sale.gainLoss > 0 && 'text-gain',
                  sale.gainLoss < 0 && 'text-loss',
                  sale.gainLoss === 0 && 'text-muted-foreground',
                )}
              >
                {formatGainLoss(sale.gainLoss)}
              </span>
            ) : (
              <Link
                to="/sneakers/$sneakerId/edit"
                params={{ sneakerId: sale.sneakerId }}
                className="shrink-0 rounded-sm text-sm font-medium underline underline-offset-4 outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {t('analytics.realized.addPrice')}
              </Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
