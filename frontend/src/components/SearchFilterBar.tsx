import { FormEvent, useState } from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import { EventSearchFilters } from '../types/api';

interface SearchFilterBarProps {
  onSearch: (filters: EventSearchFilters) => void;
  onReset: () => void;
}

const EMPTY_FILTERS: EventSearchFilters = {
  name: '',
  venue: '',
  category: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function SearchFilterBar({ onSearch, onReset }: SearchFilterBarProps) {
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSearch(filters);
  };

  const handleClear = () => {
    setFilters(EMPTY_FILTERS);
    onReset();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-mist bg-surface p-4 shadow-sm sm:p-5"
    >
      <div className="flex flex-col gap-3 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-cool-grey" />
          <input
            type="text"
            value={filters.name ?? ''}
            onChange={(e) => setFilters((prev) => ({ ...prev, name: e.target.value }))}
            placeholder="Search events by name..."
            aria-label="Search by event name"
            className="w-full rounded-xl border border-mist bg-surface py-2.5 pl-10 pr-3 text-sm text-obsidian placeholder:text-cool-grey outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20"
          />
        </div>

        <input
          type="text"
          value={filters.venue ?? ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, venue: e.target.value }))}
          placeholder="Filter by venue..."
          aria-label="Filter by venue"
          className="rounded-xl border border-mist bg-surface px-3.5 py-2.5 text-sm text-obsidian placeholder:text-cool-grey outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 md:w-48"
        />

        <select
          value={filters.category ?? ''}
          onChange={(e) => setFilters((prev) => ({ ...prev, category: e.target.value }))}
          aria-label="Filter by category"
          className="rounded-xl border border-mist bg-surface px-3.5 py-2.5 text-sm text-obsidian outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 md:w-44"
        >
          <option value="">All Categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowAdvanced((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-mist bg-surface px-3.5 py-2.5 text-sm font-medium text-obsidian transition hover:bg-canvas"
          >
            <SlidersHorizontal className="h-4 w-4 text-cool-grey" />
            <span>Filters</span>
          </button>

          <button
            type="submit"
            className="rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-hover"
          >
            Search
          </button>

          <button
            type="button"
            onClick={handleClear}
            title="Reset filters"
            className="inline-flex items-center gap-1 rounded-xl border border-mist bg-surface px-3 py-2.5 text-sm font-medium text-cool-grey transition hover:bg-canvas hover:text-obsidian"
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showAdvanced && (
        <div className="mt-4 grid grid-cols-1 gap-3 border-t border-mist pt-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className="block text-xs font-medium text-cool-grey">From Date</label>
            <input
              type="date"
              value={filters.startDate ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, startDate: e.target.value }))}
              aria-label="From Date"
              className="mt-1 w-full rounded-lg border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-cool-grey">To Date</label>
            <input
              type="date"
              value={filters.endDate ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, endDate: e.target.value }))}
              aria-label="To Date"
              className="mt-1 w-full rounded-lg border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-cool-grey">Min Price ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={filters.minPrice ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, minPrice: e.target.value }))}
              placeholder="0"
              aria-label="Min Price"
              className="mt-1 w-full rounded-lg border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-cool-grey">Max Price ($)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={filters.maxPrice ?? ''}
              onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
              placeholder="500"
              aria-label="Max Price"
              className="mt-1 w-full rounded-lg border border-mist bg-surface px-3 py-2 text-sm text-obsidian outline-none focus:border-brand"
            />
          </div>
        </div>
      )}
    </form>
  );
}
