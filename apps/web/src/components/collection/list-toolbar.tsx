import { LayoutGrid, List, Search } from 'lucide-react';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SegmentedControl } from '@/components/ui/segmented-control';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { ListView } from '@/lib/use-stored-view';

type ListToolbarProps = {
  idPrefix: string;
  searchLabel: string;
  searchPlaceholder: string;
  search: string;
  onSearchChange: (value: string) => void;
  /** Filter controls for the second row, such as selects or a segmented control. */
  filters?: ReactNode;
  sort: {
    label: string;
    value: string;
    options: { value: string; label: string }[];
    onChange: (value: string) => void;
  };
  view: ListView;
  onViewChange: (view: ListView) => void;
  /** Result count such as "12 of 48 pairs". Empty while loading. */
  countLabel: string;
  /** Whether a search, filter or sort differs from the default. */
  canReset: boolean;
  onReset: () => void;
};

/**
 * Search, filters, sort and grid/list toggle shared by the collection and grail pages.
 * Search and the view toggle share the first row; filters, count, reset and sort share the second.
 */
export function ListToolbar({
  idPrefix,
  searchLabel,
  searchPlaceholder,
  search,
  onSearchChange,
  filters,
  sort,
  view,
  onViewChange,
  countLabel,
  canReset,
  onReset,
}: ListToolbarProps) {
  const { t } = useTranslation();

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative min-w-0 flex-1 lg:max-w-md">
          <Label htmlFor={`${idPrefix}-search`} className="sr-only">
            {searchLabel}
          </Label>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            id={`${idPrefix}-search`}
            type="search"
            className="pl-9"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
          />
        </div>

        <SegmentedControl
          label={t('collection.view.label')}
          value={view}
          onChange={onViewChange}
          className="ml-auto w-auto"
          options={[
            {
              value: 'grid',
              label: t('collection.view.grid'),
              icon: <LayoutGrid className="size-4" aria-hidden />,
            },
            {
              value: 'list',
              label: t('collection.view.list'),
              icon: <List className="size-4" aria-hidden />,
            },
          ]}
        />
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        {filters}

        <div className="flex w-full flex-wrap items-center gap-x-3 gap-y-2 sm:ml-auto sm:w-auto">
          <p className="min-h-5 text-sm text-muted-foreground tabular-nums" aria-live="polite">
            {countLabel}
          </p>
          <Button type="button" variant="ghost" disabled={!canReset} onClick={onReset}>
            {t('collection.reset')}
          </Button>
          <Label htmlFor={`${idPrefix}-sort`} className="sr-only">
            {sort.label}
          </Label>
          <Select value={sort.value} onValueChange={sort.onChange}>
            <SelectTrigger id={`${idPrefix}-sort`} className="ml-auto w-56 max-w-full sm:ml-0">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sort.options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </div>
  );
}
