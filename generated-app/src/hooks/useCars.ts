import { useQuery } from "@apollo/client";
import { GET_CARS } from "@/graphql/queries";
import type { Car } from "@/types";

export function useCars() {
  const { data, loading, error, refetch } = useQuery<{ cars: Car[] }>(GET_CARS);

  return {
    cars: data?.cars ?? [],
    loading,
    error,
    refetch,
  };
}
