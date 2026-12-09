import type { sneakers as sneakersTable } from '@kixvault/db';
import { computeGainLoss, getMarketPriceForSneaker, type MarketPriceRecord } from './pricing';

type SneakerRow = typeof sneakersTable.$inferSelect;

export type CollectionMarketStats = {
  totalMarketValue: number | null;
  totalGainLoss: number | null;
  /** Pairs priced by the owner's manual value, and how much of the total they make up. */
  manualValueCount: number;
  manualValueTotal: number;
};

export function computeCollectionMarketStats(
  rows: SneakerRow[],
  prices: Map<string, MarketPriceRecord>,
): CollectionMarketStats {
  let totalMarketValue = 0;
  let totalGainLoss = 0;
  let hasMarketValue = false;
  let hasGainLoss = false;
  let manualValueCount = 0;
  let manualValueTotal = 0;

  for (const row of rows) {
    const marketPrice = getMarketPriceForSneaker(row, prices);

    if (!marketPrice) {
      continue;
    }

    hasMarketValue = true;
    totalMarketValue += marketPrice.price;

    if (marketPrice.source === 'manual') {
      manualValueCount += 1;
      manualValueTotal += marketPrice.price;
    }

    const gainLoss = computeGainLoss(row.purchasePrice, marketPrice.price);

    if (gainLoss !== null) {
      hasGainLoss = true;
      totalGainLoss += gainLoss;
    }
  }

  return {
    totalMarketValue: hasMarketValue ? totalMarketValue : null,
    totalGainLoss: hasGainLoss ? totalGainLoss : null,
    manualValueCount,
    manualValueTotal,
  };
}
