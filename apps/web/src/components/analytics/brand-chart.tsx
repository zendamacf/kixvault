import type { BrandBreakdownEntry } from '@kixvault/shared';
import { useTranslation } from 'react-i18next';
import { CountBarChart } from './count-bar-chart';

/** Pairs owned per brand. */
export function BrandChart({ data }: { data: BrandBreakdownEntry[] }) {
  const { t } = useTranslation();

  return (
    <CountBarChart
      data={data}
      caption={t('charts.pairsPerBrand')}
      labelHeader={t('charts.brand')}
      color="var(--chart-3)"
    />
  );
}
