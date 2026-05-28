import { Alert, Box, CircularProgress, Typography } from "@mui/material";
import type { Car } from "@/types";
import CarCard from "@/components/CarCard";

interface CarListProps {
  cars: Car[];
  loading: boolean;
  error?: Error;
}

export default function CarList({ cars, loading, error }: CarListProps) {
  if (loading) {
    return (
      <Box display="flex" justifyContent="center" py={4}>
        <CircularProgress aria-label="Loading cars" />
      </Box>
    );
  }

  if (error) {
    return <Alert severity="error">{error.message}</Alert>;
  }

  if (cars.length === 0) {
    return (
      <Typography color="text.secondary" data-testid="empty-list">
        No cars match your filters.
      </Typography>
    );
  }

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: {
          xs: "1fr",
          sm: "repeat(2, 1fr)",
          lg: "repeat(3, 1fr)",
        },
        gap: 2,
      }}
    >
      {cars.map((car) => (
        <CarCard key={car.id} car={car} />
      ))}
    </Box>
  );
}
