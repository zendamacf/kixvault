import type { VariantPrice } from './schemas/pricing';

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
