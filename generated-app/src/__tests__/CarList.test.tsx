import { render, screen } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import CarList from "@/components/CarList";
import type { Car } from "@/types";

const mockCar: Car = {
  id: "1",
  make: "Toyota",
  model: "Camry",
  year: 2024,
  color: "Silver",
  mobile: "https://placehold.co/640x360",
  tablet: "https://placehold.co/1023x576",
  desktop: "https://placehold.co/1440x810",
};

describe("CarList", () => {
  it("shows loading state", () => {
    render(<CarList cars={[]} loading={true} />);
    expect(screen.getByRole("progressbar")).toBeInTheDocument();
  });

  it("renders car cards when data is loaded", () => {
    render(<CarList cars={[mockCar]} loading={false} />);
    expect(screen.getByText("2024 Toyota Camry")).toBeInTheDocument();
    expect(screen.getByText("Color: Silver")).toBeInTheDocument();
    expect(screen.getByTestId("car-card-1")).toBeInTheDocument();
  });

  it("shows empty message when no cars", () => {
    render(<CarList cars={[]} loading={false} />);
    expect(screen.getByTestId("empty-list")).toBeInTheDocument();
  });

  it("shows error message when fetch fails", () => {
    render(
      <CarList
        cars={[]}
        loading={false}
        error={new Error("Failed to load cars")}
      />
    );
    expect(screen.getByText("Failed to load cars")).toBeInTheDocument();
  });
});
