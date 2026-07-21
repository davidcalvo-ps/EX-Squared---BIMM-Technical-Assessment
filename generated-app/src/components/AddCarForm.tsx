import { useState } from "react";
import { useMutation } from "@apollo/client";
import {
  Alert,
  Box,
  Button,
  Paper,
  TextField,
  Typography,
} from "@mui/material";
import { ADD_CAR, GET_CARS } from "@/graphql/queries";

interface AddCarFormProps {
  onAdded?: () => void;
}

export default function AddCarForm({ onAdded }: AddCarFormProps) {
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [year, setYear] = useState("");
  const [color, setColor] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [addCar, { loading }] = useMutation(ADD_CAR, {
    refetchQueries: [{ query: GET_CARS }],
    onCompleted: () => {
      setMake("");
      setModel("");
      setYear("");
      setColor("");
      setSubmitError(null);
      onAdded?.();
    },
    onError: (err) => setSubmitError(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    const yearNum = parseInt(year, 10);
    if (!make.trim() || !model.trim() || !color.trim() || Number.isNaN(yearNum)) {
      setSubmitError("Please fill all fields with valid values.");
      return;
    }
    void addCar({
      variables: { make: make.trim(), model: model.trim(), year: yearNum, color: color.trim() },
    });
  };

  return (
    <Paper sx={{ p: 3, mb: 3 }} component="section" aria-label="Add car form">
      <Typography variant="h6" gutterBottom>
        Add Car
      </Typography>
      {submitError && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {submitError}
        </Alert>
      )}
      <Box
        component="form"
        noValidate
        onSubmit={handleSubmit}
        sx={{ display: "flex", flexWrap: "wrap", gap: 2, alignItems: "flex-start" }}
      >
        <TextField
          label="Make"
          value={make}
          onChange={(e) => setMake(e.target.value)}
          required
          size="small"
        />
        <TextField
          label="Model"
          value={model}
          onChange={(e) => setModel(e.target.value)}
          required
          size="small"
        />
        <TextField
          label="Year"
          type="number"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          required
          size="small"
          inputProps={{ min: 1900, max: 2100 }}
        />
        <TextField
          label="Color"
          value={color}
          onChange={(e) => setColor(e.target.value)}
          required
          size="small"
        />
        <Button type="submit" variant="contained" disabled={loading}>
          {loading ? "Adding…" : "Add Car"}
        </Button>
      </Box>
    </Paper>
  );
}
