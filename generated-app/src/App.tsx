import { Container, Typography } from "@mui/material";
import AddCarForm from "@/components/AddCarForm";
import CarList from "@/components/CarList";
import SearchAndSort from "@/components/SearchAndSort";
import { useCarFilters } from "@/hooks/useCarFilters";
import { useCars } from "@/hooks/useCars";

export default function App() {
  const { cars, loading, error } = useCars();
  const {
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
  } = useCarFilters(cars);

  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Typography variant="h3" component="h1" gutterBottom>
        Car Inventory Manager
      </Typography>

      <AddCarForm />
      <SearchAndSort
        search={search}
        onSearchChange={setSearch}
        yearFilter={yearFilter}
        onYearFilterChange={setYearFilter}
        availableYears={availableYears}
        sortField={sortField}
        onSortFieldChange={setSortField}
        sortDirection={sortDirection}
        onSortDirectionChange={setSortDirection}
      />
      <CarList cars={filteredCars} loading={loading} error={error} />
    </Container>
  );
}
