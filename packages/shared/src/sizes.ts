import type { VariantPrice } from './schemas/pricing';
import type { SizeSystem } from './types';

/** StockX's size type for women's sizes ("us w"); the "W" itself is stripped from the size. */
const WOMENS_SIZE_TYPE = 'us w';

/**
 * The size system a catalog product's sizes are in: "womens" when every variant is a women's
 * size (a women's-only release), otherwise "mens". A unisex release lists men's sizes, so its
 * plain sizes are men's.
 */
export function inferSizeSystem(variantPrices: VariantPrice[]): SizeSystem {
  const isWomensOnly =
    variantPrices.length > 0 &&
    variantPrices.every((variant) => variant.sizeType?.trim().toLowerCase() === WOMENS_SIZE_TYPE);

  return isWomensOnly ? 'womens' : 'mens';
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

/** The variant price for a stored size, or null when the product has no price for it. */
export function matchVariantPrice(
  size: number | undefined,
  variantPrices: VariantPrice[],
): VariantPrice | null {
  if (size == null || Number.isNaN(size)) {
    return null;
  }

  const normalizedSize = normalizeSizeValue(size);

  return (
    variantPrices.find((variant) => normalizeSizeValue(variant.size) === normalizedSize) ?? null
  );
}
