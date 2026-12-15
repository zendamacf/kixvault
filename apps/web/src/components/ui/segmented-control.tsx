import { ToggleGroup } from 'radix-ui';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type SegmentedControlOption<T extends string> = {
  value: T;
  label: string;
  /** Shown instead of the label, which then only names the option for assistive tech. */
  icon?: ReactNode;
};

type SegmentedControlProps<T extends string> = {
  label: string;
  value: T;
  options: SegmentedControlOption<T>[];
  onChange: (value: T) => void;
  /** `sm` is a compact pill for toggles that sit in a card header. */
  size?: 'default' | 'sm';
  className?: string;
};

/**
 * Pill-shaped switch between a small set of mutually exclusive modes.
 * Built on Radix ToggleGroup, so arrow keys move between options and one option is always on.
 */
export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  size = 'default',
  className,
}: SegmentedControlProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        // Radix reports an empty value when the active item is pressed again; keep the mode.
        if (next) {
          onChange(next as T);
        }
      }}
      className={cn(
        'inline-flex w-full rounded-full bg-muted sm:w-fit',
        size === 'sm' ? 'p-0.5' : 'p-1',
        className,
      )}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          aria-label={option.icon ? option.label : undefined}
          title={option.icon ? option.label : undefined}
          className={cn(
            'flex-1 rounded-full font-medium text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 data-[state=on]:bg-foreground data-[state=on]:text-background sm:flex-none',
            size === 'sm' ? 'h-6 text-xs' : 'h-9 text-sm',
            option.icon
              ? 'flex items-center justify-center px-3'
              : size === 'sm'
                ? 'px-2.5'
                : 'px-4',
          )}
        >
          {option.icon ?? option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
