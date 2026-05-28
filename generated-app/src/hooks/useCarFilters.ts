import { useMemo, useState } from "react";
import type { Car } from "@/types";

export type SortField = "year" | "make";
export type SortDirection = "asc" | "desc";

export function useCarFilters(cars: Car[]) {
  const [search, setSearch] = useState("");
  const [yearFilter, setYearFilter] = useState<number | "">("");
  const [sortField, setSortField] = useState<SortField>("year");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const filteredCars = useMemo(() => {
    let result = [...cars];

    const query = search.trim().toLowerCase();
    if (query) {
      result = result.filter((car) =>
        car.model.toLowerCase().includes(query)
      );
    }

    if (yearFilter !== "") {
      result = result.filter((car) => car.year === yearFilter);
    }

    result.sort((a, b) => {
      const aVal = a[sortField];
      const bVal = b[sortField];
      if (aVal < bVal) return sortDirection === "asc" ? -1 : 1;
      if (aVal > bVal) return sortDirection === "asc" ? 1 : -1;
      return 0;
    });

    return result;
  }, [cars, search, yearFilter, sortField, sortDirection]);

  const availableYears = useMemo(
    () => [...new Set(cars.map((c) => c.year))].sort((a, b) => b - a),
    [cars]
  );

  return {
    search,
    setSearch,
    yearFilter,
    setYearFilter,
    sortField,
    setSortField,
    sortDirection,
    setSortDirection,
    filteredCars,
    availableYears,
  };
}
