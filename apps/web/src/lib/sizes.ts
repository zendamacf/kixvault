import type { SizeSystem } from '@kixvault/shared';
import { i18n } from '@/i18n';

/**
 * A size as it is shown: "10" for men's, "8W" for women's, "5Y" for youth. Men's is the default
 * and gets no suffix. `long` spells the system out ("8 (Women's)") for the pair's detail page.
 */
export function formatSize(
  size: number,
  system: SizeSystem = 'mens',
  { long = false }: { long?: boolean } = {},
): string {
  return long
    ? i18n.t(`sizeSystem.long.${system}`, { size })
    : i18n.t(`sizeSystem.short.${system}`, { size });
}

export function formatSizeSystem(system: SizeSystem): string {
  return i18n.t(`sizeSystem.option.${system}`);
}
