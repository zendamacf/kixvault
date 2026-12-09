import type { VariantPrice } from './schemas/pricing';
import type { SizeSystem } from './types';

/**
 * The size system a catalog product is mainly sold in: men's when it lists any men's size,
 * else women's (a women's-only release), else youth. Unisex releases count as men's.
 */
export function primarySizeSystem(systems: Iterable<SizeSystem | null>): SizeSystem {
  const present = new Set(systems);

  if (present.has('mens')) {
    return 'mens';
  }

  if (present.has('womens')) {
    return 'womens';
  }

  return present.has('youth') ? 'youth' : 'mens';
}

/**
 * The prices of a product (variants or snapshots) in its main size system, the ones its price
 * range covers: men's for a unisex release, women's for a women's-only one.
 */
export function inPrimarySizeSystem<T extends { sizeSystem: SizeSystem | null }>(items: T[]): T[] {
  const sizeSystem = primarySizeSystem(items.map((item) => item.sizeSystem));
  return items.filter((item) => item.sizeSystem === sizeSystem);
}

/** The size system to suggest for a pair or grail of a catalog product. */
export function inferSizeSystem(variantPrices: VariantPrice[]): SizeSystem {
  return primarySizeSystem(variantPrices.map((variant) => variant.sizeSystem));
}

/** A size as a comparable string: 10 and "10.0" become "10", 10.5 becomes "10.5". */
export function normalizeSizeValue(size: number | string): string {
  const numericSize = typeof size === 'number' ? size : Number(size);

  if (!Number.isFinite(numericSize)) {
    return String(size).trim();
  }

  if (Number.isInteger(numericSize)) {
    return String(numericSize);
  }

  return numericSize.toFixed(1);
}

/**
 * The variant price for a stored size in its size system, or null when the product has no
 * price for it. A women's 8 matches StockX's "8W", not the men's 8.
 */
export function matchVariantPrice(
  size: number | undefined,
  sizeSystem: SizeSystem,
  variantPrices: VariantPrice[],
): VariantPrice | null {
  if (size == null || Number.isNaN(size)) {
    return null;
  }

  const normalizedSize = normalizeSizeValue(size);

  return (
    variantPrices.find(
      (variant) =>
        variant.sizeSystem === sizeSystem && normalizeSizeValue(variant.size) === normalizedSize,
    ) ?? null
  );
}
