import {
  SNEAKER_PAIR_BACK_PATH,
  SNEAKER_PAIR_FRONT_PATH,
  SNEAKER_PAIR_TRANSFORM,
} from '@/components/layout/sneaker-pair-art';
import { cn } from '@/lib/utils';

type LogoMarkProps = {
  className?: string;
};

/**
 * The KixVault sneaker-pair logo in the current text color, without the wordmark, for muted
 * placeholders such as empty states and error pages. Shape lives in sneaker-pair-art.ts.
 */
export function LogoMark({ className }: LogoMarkProps) {
  return (
    <svg
      // The artwork's bounds once SNEAKER_PAIR_TRANSFORM is applied.
      viewBox="128 212 780 616"
      aria-hidden="true"
      focusable="false"
      shapeRendering="geometricPrecision"
      className={cn('fill-current', className)}
    >
      <g transform={SNEAKER_PAIR_TRANSFORM}>
        <path d={SNEAKER_PAIR_BACK_PATH} />
        <path d={SNEAKER_PAIR_FRONT_PATH} />
      </g>
    </svg>
  );
}
