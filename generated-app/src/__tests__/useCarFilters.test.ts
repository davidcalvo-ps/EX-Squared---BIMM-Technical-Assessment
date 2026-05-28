import { renderHook, act } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { useCarFilters } from "@/hooks/useCarFilters";
import type { Car } from "@/types";

const mockCars: Car[] = [
  {
    id: "1",
    make: "Toyota",
    model: "Camry",
    year: 2024,
    color: "Silver",
    mobile: "",
    tablet: "",
    desktop: "",
  },
  {
    id: "2",
    make: "Honda",
    model: "Civic",
    year: 2023,
    color: "Blue",
    mobile: "",
    tablet: "",
    desktop: "",
  },
];

describe("useCarFilters", () => {
  it("filters cars by model search", () => {
    const { result } = renderHook(() => useCarFilters(mockCars));

    act(() => result.current.setSearch("civic"));

    expect(result.current.filteredCars).toHaveLength(1);
    expect(result.current.filteredCars[0]?.model).toBe("Civic");
  });

  it("sorts cars by make ascending", () => {
    const { result } = renderHook(() => useCarFilters(mockCars));

    act(() => {
      result.current.setSortField("make");
      result.current.setSortDirection("asc");
    });

    expect(result.current.filteredCars[0]?.make).toBe("Honda");
    expect(result.current.filteredCars[1]?.make).toBe("Toyota");
  });
});
