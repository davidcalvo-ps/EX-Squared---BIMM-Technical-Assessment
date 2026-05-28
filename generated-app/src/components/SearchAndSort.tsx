import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import type { SortDirection, SortField } from "@/hooks/useCarFilters";

interface SearchAndSortProps {
  search: string;
  onSearchChange: (value: string) => void;
  yearFilter: number | "";
  onYearFilterChange: (value: number | "") => void;
  availableYears: number[];
  sortField: SortField;
  onSortFieldChange: (field: SortField) => void;
  sortDirection: SortDirection;
  onSortDirectionChange: (direction: SortDirection) => void;
}

export default function SearchAndSort({
  search,
  onSearchChange,
  yearFilter,
  onYearFilterChange,
  availableYears,
  sortField,
  onSortFieldChange,
  sortDirection,
  onSortDirectionChange,
}: SearchAndSortProps) {
  return (
    <Box
      sx={{
        display: "flex",
        flexWrap: "wrap",
        gap: 2,
        mb: 3,
        alignItems: "center",
      }}
    >
      <TextField
        label="Search by model"
        value={search}
        onChange={(e) => onSearchChange(e.target.value)}
        size="small"
        sx={{ minWidth: 200 }}
        inputProps={{ "aria-label": "Search by model" }}
      />

      <FormControl size="small" sx={{ minWidth: 120 }}>
        <InputLabel id="year-filter-label">Year</InputLabel>
        <Select
          labelId="year-filter-label"
          label="Year"
          value={yearFilter === "" ? "" : String(yearFilter)}
          onChange={(e) => {
            const val = e.target.value;
            onYearFilterChange(val === "" ? "" : Number(val));
          }}
        >
          <MenuItem value="">All years</MenuItem>
          {availableYears.map((year) => (
            <MenuItem key={year} value={String(year)}>
              {year}
            </MenuItem>
          ))}
        </Select>
      </FormControl>

      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <Typography variant="body2" color="text.secondary">
          Sort by:
        </Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={sortField}
          onChange={(_, value: SortField | null) => {
            if (value) onSortFieldChange(value);
          }}
        >
          <ToggleButton value="year">Year</ToggleButton>
          <ToggleButton value="make">Make</ToggleButton>
        </ToggleButtonGroup>
        <ToggleButtonGroup
          exclusive
          size="small"
          value={sortDirection}
          onChange={(_, value: SortDirection | null) => {
            if (value) onSortDirectionChange(value);
          }}
        >
          <ToggleButton value="asc">Asc</ToggleButton>
          <ToggleButton value="desc">Desc</ToggleButton>
        </ToggleButtonGroup>
      </Box>
    </Box>
  );
}
