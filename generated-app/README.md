# Generated Car Inventory Manager

Sample output produced by the codegen agent (see [`AGENT.md`](../AGENT.md)).

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run test
npm run typecheck
npm run build
```

## Features

- List cars via Apollo `GetCars` (`useCars`)
- Search by model; sort by year or make
- Optional year filter (`useCarFilters`)
- MUI cards with responsive images (≤640 / 641–1023 / ≥1024)
- Add Car form via `AddCar` mutation with client-side validation
- Unit tests for App, CarList, filters, responsive images, and AddCarForm
