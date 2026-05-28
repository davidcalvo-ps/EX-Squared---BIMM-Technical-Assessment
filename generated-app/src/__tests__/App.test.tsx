import { render, screen } from "@testing-library/react";
import { MockedProvider } from "@apollo/client/testing";
import { describe, it, expect } from "vitest";
import { GET_CARS } from "@/graphql/queries";
import App from "@/App";

const mockCars = [
  {
    id: "1",
    make: "Toyota",
    model: "Camry",
    year: 2024,
    color: "Silver",
    mobile: "https://placehold.co/640x360",
    tablet: "https://placehold.co/1023x576",
    desktop: "https://placehold.co/1440x810",
    __typename: "Car" as const,
  },
];

const mocks = [
  {
    request: { query: GET_CARS },
    result: { data: { cars: mockCars } },
  },
];

describe("App", () => {
  it("renders inventory with cars from GraphQL", async () => {
    render(
      <MockedProvider mocks={mocks}>
        <App />
      </MockedProvider>
    );

    expect(screen.getByText("Car Inventory Manager")).toBeInTheDocument();
    expect(await screen.findByText("2024 Toyota Camry")).toBeInTheDocument();
    expect(screen.getByLabelText("Search by model")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add car/i })).toBeInTheDocument();
  });
});
