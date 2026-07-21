import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MockedProvider } from "@apollo/client/testing";
import { describe, it, expect, vi } from "vitest";
import { ADD_CAR, GET_CARS } from "@/graphql/queries";
import AddCarForm from "@/components/AddCarForm";

function field(label: RegExp) {
  return screen.getByLabelText(label);
}

describe("AddCarForm", () => {
  it("shows validation error when fields are empty", async () => {
    const user = userEvent.setup();
    render(
      <MockedProvider mocks={[]}>
        <AddCarForm />
      </MockedProvider>
    );

    await user.click(screen.getByRole("button", { name: /add car/i }));

    expect(
      await screen.findByText("Please fill all fields with valid values.")
    ).toBeInTheDocument();
  });

  it("shows validation error for invalid year", async () => {
    const user = userEvent.setup();
    render(
      <MockedProvider mocks={[]}>
        <AddCarForm />
      </MockedProvider>
    );

    await user.type(field(/make/i), "Toyota");
    await user.type(field(/model/i), "Camry");
    fireEvent.change(field(/year/i), { target: { value: "abc" } });
    await user.type(field(/color/i), "Silver");
    await user.click(screen.getByRole("button", { name: /add car/i }));

    expect(
      await screen.findByText("Please fill all fields with valid values.")
    ).toBeInTheDocument();
  });

  it("submits AddCar mutation with valid values", async () => {
    const user = userEvent.setup();
    const onAdded = vi.fn();

    const mocks = [
      {
        request: {
          query: ADD_CAR,
          variables: {
            make: "Toyota",
            model: "Camry",
            year: 2024,
            color: "Silver",
          },
        },
        result: {
          data: {
            addCar: {
              id: "99",
              make: "Toyota",
              model: "Camry",
              year: 2024,
              color: "Silver",
              mobile: "m",
              tablet: "t",
              desktop: "d",
              __typename: "Car",
            },
          },
        },
      },
      {
        request: { query: GET_CARS },
        result: { data: { cars: [] } },
      },
    ];

    render(
      <MockedProvider mocks={mocks}>
        <AddCarForm onAdded={onAdded} />
      </MockedProvider>
    );

    await user.type(field(/make/i), "Toyota");
    await user.type(field(/model/i), "Camry");
    await user.type(field(/year/i), "2024");
    await user.type(field(/color/i), "Silver");
    await user.click(screen.getByRole("button", { name: /add car/i }));

    await waitFor(() => expect(onAdded).toHaveBeenCalled());
    expect(field(/make/i)).toHaveValue("");
  });
});
