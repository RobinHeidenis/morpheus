import { useLocalStorage } from "@/hooks/use-local-storage";
import {
  DEFAULT_FILTERS,
  type FilterOptions,
  QUALITY_LABELS,
  RANGE_LABELS,
  SORT_LABELS,
  SORTS,
  type TorrentFilters,
} from "@/lib/torrents";
import type { ReactNode } from "react";

export function useTorrentFilters() {
  const [stored, setFilters] = useLocalStorage<Partial<TorrentFilters>>(
    "morpheus:torrent-filters",
    DEFAULT_FILTERS,
  );
  const filters: TorrentFilters = { ...DEFAULT_FILTERS, ...stored };
  return [filters, setFilters] as const;
}

const toggle = <T,>(list: T[], item: T) =>
  list.includes(item) ? list.filter((i) => i !== item) : [...list, item];

const Chip = ({
  active,
  onClick,
  color = "peach",
  children,
}: {
  active: boolean;
  onClick: () => void;
  color?: "peach" | "mauve" | "green";
  children: ReactNode;
}) => {
  const activeClass = {
    peach: "border-ctp-peach bg-ctp-peach text-ctp-base",
    mauve: "border-ctp-mauve bg-ctp-mauve text-ctp-base",
    green: "border-ctp-green bg-ctp-green text-ctp-base",
  }[color];
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-0.5 text-sm transition-colors ${
        active
          ? activeClass
          : "border-ctp-surface1 text-ctp-subtext0 hover:border-ctp-overlay0"
      }`}
    >
      {children}
    </button>
  );
};

const Group = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    <span className="mr-0.5 text-xs text-ctp-subtext0">{label}</span>
    {children}
  </div>
);

export const TorrentFilterBar = ({
  filters,
  options,
  onChange,
}: {
  filters: TorrentFilters;
  options: FilterOptions;
  onChange: (filters: TorrentFilters) => void;
}) => (
  <div className="mb-4 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg bg-ctp-mantle p-3">
    {options.qualities.length > 1 && (
      <Group label="Quality">
        {options.qualities.map((quality) => (
          <Chip
            key={quality}
            active={filters.qualities.includes(quality)}
            onClick={() =>
              onChange({
                ...filters,
                qualities: toggle(filters.qualities, quality),
              })
            }
          >
            {QUALITY_LABELS[quality]}
          </Chip>
        ))}
      </Group>
    )}
    {options.codecs.length > 1 && (
      <Group label="Codec">
        {options.codecs.map((codec) => (
          <Chip
            key={codec}
            color="mauve"
            active={filters.codecs.includes(codec)}
            onClick={() =>
              onChange({ ...filters, codecs: toggle(filters.codecs, codec) })
            }
          >
            {codec}
          </Chip>
        ))}
      </Group>
    )}
    {options.ranges.length > 1 && (
      <Group label="Range">
        {options.ranges.map((range) => (
          <Chip
            key={range}
            color="mauve"
            active={filters.ranges.includes(range)}
            onClick={() =>
              onChange({ ...filters, ranges: toggle(filters.ranges, range) })
            }
          >
            {RANGE_LABELS[range]}
          </Chip>
        ))}
      </Group>
    )}
    <Group label="Sort">
      {SORTS.map((sort) => (
        <Chip
          key={sort}
          active={filters.sort === sort}
          onClick={() => onChange({ ...filters, sort })}
        >
          {SORT_LABELS[sort]}
        </Chip>
      ))}
    </Group>
    {options.hasDead && (
      <Chip
        color="green"
        active={filters.hideDead}
        onClick={() => onChange({ ...filters, hideDead: !filters.hideDead })}
      >
        Hide 0 seeds
      </Chip>
    )}
  </div>
);
