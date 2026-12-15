import { useQuery } from '@tanstack/react-query';
import { createFileRoute } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { BackLink } from '@/components/layout/back-link';
import { MonthlySummaryView } from '@/components/summaries/monthly-summary-view';
import { Skeleton } from '@/components/ui/skeleton';
import { summaryQueryOptions } from '@/lib/queries';

export const Route = createFileRoute('/_authenticated/summaries/$month')({
  component: MonthlySummaryPage,
});

function MonthlySummaryPage() {
  const { t } = useTranslation();
  const { month } = Route.useParams();
  const { data, isLoading, error } = useQuery(summaryQueryOptions(month));

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-6" aria-hidden>
        <div className="space-y-4">
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-8 w-full max-w-sm" />
          <Skeleton className="h-14 w-2/3 max-w-xs" />
        </div>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-[2fr_1fr_1fr_1fr]">
          <Skeleton className="col-span-2 h-32 rounded-2xl lg:col-span-1" />
          {[0, 1, 2].map((index) => (
            <Skeleton key={index} className="h-32 rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <BackLink to="/">{t('common.backToCollection')}</BackLink>
        <p className="text-sm text-muted-foreground" role="alert">
          {error?.message ?? t('summaries.notFound')}
        </p>
      </div>
    );
  }

  return <MonthlySummaryView data={data} />;
}
