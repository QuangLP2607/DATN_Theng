import { useState } from "react";
import { useDebounce } from "use-debounce";

import type { DataTableSort } from "@/components/data-display/DataTable";

interface UseListParamsOptions<TFilters> {
  pageSize?: number;
  initialFilters: TFilters;
  debounceMs?: number;
}

const useListParams = <TFilters extends object>({
  pageSize: initialPageSize = 10,
  initialFilters,
  debounceMs = 400,
}: UseListParamsOptions<TFilters>) => {
  const [page, setPageState] = useState(1);
  const [pageSize, setPageSizeState] = useState(initialPageSize);
  const [search, setSearchState] = useState("");
  const [filters, setFiltersState] = useState<TFilters>(initialFilters);
  const [sort, setSortState] = useState<DataTableSort | null>(null);

  const [debouncedSearch] = useDebounce(search, debounceMs);

  const setPage = (value: number) => {
    setPageState(value);
  };

  const setPageSize = (value: number) => {
    setPageSizeState(value);
    setPageState(1);
  };

  const setSearch = (value: string) => {
    setSearchState(value);
    setPageState(1);
  };

  const setFilters = (value: TFilters) => {
    setFiltersState(value);
    setPageState(1);
  };

  const updateFilter = <K extends keyof TFilters>(
    key: K,
    value: TFilters[K],
  ) => {
    setFiltersState((prev) => ({
      ...prev,
      [key]: value,
    }));
    setPageState(1);
  };

  const setSort = (value: DataTableSort | null) => {
    setSortState(value);
    setPageState(1);
  };

  const reset = () => {
    setPageState(1);
    setPageSizeState(initialPageSize);
    setSearchState("");
    setFiltersState(initialFilters);
    setSortState(null);
  };

  return {
    page,
    setPage,
    pageSize,
    setPageSize,
    search,
    debouncedSearch,
    setSearch,
    filters,
    setFilters,
    updateFilter,
    sort,
    setSort,
    reset,
  };
};

export default useListParams;
