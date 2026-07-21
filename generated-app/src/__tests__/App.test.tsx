import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing";
import { GraphQLError } from "graphql";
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
  {
    id: "2",
    make: "Honda",
    model: "Civic",
    year: 2023,
    color: "Blue",
    mobile: "https://placehold.co/640x360",
    tablet: "https://placehold.co/1023x576",
    desktop: "https://placehold.co/1440x810",
    __typename: "Car" as const,
  },
];

const successMocks = [
  {
    request: { query: GET_CARS },
    result: { data: { cars: mockCars } },
  },
];

describe("App", () => {
  it("renders inventory with cars from GraphQL", async () => {
    render(
      <MockedProvider mocks={successMocks}>
        <App />
      </MockedProvider>
    );

    expect(screen.getByText("Car Inventory Manager")).toBeInTheDocument();
    expect(await screen.findByText("2024 Toyota Camry")).toBeInTheDocument();
    expect(screen.getByLabelText("Search by model")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /add car/i })).toBeInTheDocument();
  });

  it("shows loading then list", async () => {
    render(
      <MockedProvider mocks={successMocks}>
        <App />
      </MockedProvider>
    );

    expect(screen.getByRole("progressbar")).toBeInTheDocument();
    expect(await screen.findByText("2024 Toyota Camry")).toBeInTheDocument();
  });

  it("shows GraphQL error state", async () => {
    const errorMocks = [
      {
        request: { query: GET_CARS },
        result: { errors: [new GraphQLError("Network boom")] },
      },
    ];

    render(
      <MockedProvider mocks={errorMocks}>
        <App />
      </MockedProvider>
    );

    expect(await screen.findByText(/Network boom|boom/i)).toBeInTheDocument();
  });

  it("filters the list when searching by model", async () => {
    const user = userEvent.setup();
    render(
      <MockedProvider mocks={successMocks}>
        <App />
      </MockedProvider>
    );

    await screen.findByText("2024 Toyota Camry");
    await user.type(screen.getByLabelText("Search by model"), "civic");

    await waitFor(() => {
      expect(screen.queryByText("2024 Toyota Camry")).not.toBeInTheDocument();
    });
    expect(screen.getByText("2023 Honda Civic")).toBeInTheDocument();
  });
});
