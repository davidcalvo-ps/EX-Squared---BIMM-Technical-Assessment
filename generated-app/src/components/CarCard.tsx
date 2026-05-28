import {
  Card,
  CardContent,
  CardMedia,
  Typography,
} from "@mui/material";
import type { Car } from "@/types";
import { useResponsiveImage } from "@/hooks/useResponsiveImage";

interface CarCardProps {
  car: Car;
}

export default function CarCard({ car }: CarCardProps) {
  const imageSrc = useResponsiveImage(car);

  return (
    <Card data-testid={`car-card-${car.id}`}>
      <CardMedia
        component="img"
        height="200"
        image={imageSrc}
        alt={`${car.year} ${car.make} ${car.model}`}
      />
      <CardContent>
        <Typography variant="h6" component="h2">
          {car.year} {car.make} {car.model}
        </Typography>
        <Typography color="text.secondary">Color: {car.color}</Typography>
      </CardContent>
    </Card>
  );
}
