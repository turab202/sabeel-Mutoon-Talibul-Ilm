'use client';

import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';

export interface DataColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right';
  render: (row: T) => React.ReactNode;
}

export function DataTable<T>({
  data,
  columns,
  rowKey,
  searchPlaceholder = 'Search records...',
  searchableText,
  filterOptions,
  filterValue,
  emptyTitle = 'No matching records',
  emptyDescription = 'Try adjusting your search query or active filter.',
}: {
  data: T[];
  columns: DataColumn<T>[];
  rowKey: (row: T) => string;
  searchPlaceholder?: string;
  searchableText?: (row: T) => string;
  filterOptions?: { label: string; value: string }[];
  filterValue?: (row: T) => string;
  emptyTitle?: string;
  emptyDescription?: string;
}) {
  const [query, setQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');

  const filtered = useMemo(() => {
    return data.filter((row) => {
      if (activeFilter !== 'all' && filterValue && filterValue(row) !== activeFilter) {
        return false;
      }
      if (query.trim() && searchableText) {
        return searchableText(row).toLowerCase().includes(query.trim().toLowerCase());
      }
      return true;
    });
  }, [data, activeFilter, filterValue, query, searchableText]);

  return (
    <div className="space-y-4">
      {(searchableText || filterOptions) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          {searchableText && (
            <div className="relative w-full sm:max-w-xs">
              <Search
                className="w-4 h-4 text-[#737B75] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={searchPlaceholder}
                className="w-full h-9 pl-9 pr-3 rounded-lg bg-[#FFFFFF] border border-[#D4D8CE] text-sm text-[#202923] placeholder:text-[#737B75]/75 focus-visible:outline-none focus-visible:border-[#173D35]"
              />
            </div>
          )}

          {filterOptions && (
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EFECE0] rounded-lg border border-[#E7E9E3]">
              <button
                type="button"
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  activeFilter === 'all'
                    ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                    : 'text-[#525D56] hover:text-[#202923]'
                }`}
              >
                All
              </button>
              {filterOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setActiveFilter(opt.value)}
                  className={`px-3 py-1 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    activeFilter === opt.value
                      ? 'bg-[#FFFFFF] text-[#173D35] border border-[#E7E9E3]'
                      : 'text-[#525D56] hover:text-[#202923]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState title={emptyTitle} description={emptyDescription} />
      ) : (
        <>
          <div className="space-y-3 xl:hidden">
            {filtered.map((row) => (
              <article
                key={rowKey(row)}
                className="space-y-3 rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] p-4"
              >
                {columns.map((col) => (
                  <div key={col.key} className="grid grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-3">
                    <p className="min-w-0 break-words text-xs font-medium text-[#737B75]">{col.header}</p>
                    <div className="min-w-0 break-words text-sm text-[#202923]">{col.render(row)}</div>
                  </div>
                ))}
              </article>
            ))}
          </div>

          <div className="hidden overflow-hidden rounded-xl border border-[#E7E9E3] bg-[#FFFFFF] xl:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-max border-collapse text-left">
              <thead>
                <tr className="bg-[#FAF8F2] border-b border-[#E7E9E3] text-xs font-medium text-[#737B75]">
                  {columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-4 py-3 whitespace-nowrap ${
                        col.align === 'right' ? 'text-right' : 'text-left'
                      }`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7E9E3] text-sm">
                {filtered.map((row) => (
                  <tr
                    key={rowKey(row)}
                    className="hover:bg-[#FAF8F2]/80 transition-colors"
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3.5 align-middle ${
                          col.align === 'right' ? 'text-right tabular-nums' : 'text-left'
                        }`}
                      >
                        {col.render(row)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
