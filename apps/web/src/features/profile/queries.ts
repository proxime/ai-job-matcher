import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { getProfile, saveProfile } from "./api.ts";

export const profileQuery = queryOptions({
  queryKey: ["profile"],
  queryFn: getProfile,
});

export function useProfile() {
  return useQuery(profileQuery);
}

export function useSaveProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveProfile,
    onSuccess: (profile) => {
      queryClient.setQueryData(profileQuery.queryKey, profile);
      toast.success("Profile saved.");
    },
    onError: () =>
      toast.error("We couldn't save your profile. Try again in a moment."),
  });
}
