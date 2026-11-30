import { applyOfferPatch } from "@jm/shared";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createContract,
  deleteContract,
  getContract,
  getDraft,
  listContracts,
  updateContract,
} from "./api.ts";
import type { ContractPatch, Offer, OfferSummary } from "./types.ts";

const contractKeys = {
  all: ["contracts"] as const,
  list: ["contracts", "list"] as const,
  detail: (id: string) => ["contracts", "detail", id] as const,
};

export function useContracts() {
  return useQuery({ queryKey: contractKeys.list, queryFn: listContracts });
}

export function useContract(id: string) {
  return useQuery({
    queryKey: contractKeys.detail(id),
    queryFn: () => getContract(id),
    retry: false,
  });
}

export function useDraft(id: string) {
  return useQuery({
    queryKey: ["drafts", id],
    queryFn: () => getDraft(id),
    retry: false,
  });
}

export function useCreateContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createContract,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: contractKeys.all }),
    onError: () =>
      toast.error("We couldn't save this contract. Try again in a moment."),
  });
}

export function useUpdateContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, patch }: { id: string; patch: ContractPatch }) =>
      updateContract(id, patch),
    onMutate: async ({ id, patch }) => {
      await queryClient.cancelQueries({ queryKey: contractKeys.all });

      const previousList = queryClient.getQueryData<OfferSummary[]>(
        contractKeys.list,
      );
      const previousDetail = queryClient.getQueryData<Offer>(
        contractKeys.detail(id),
      );

      queryClient.setQueryData<OfferSummary[]>(contractKeys.list, (current) =>
        current?.map((contract) =>
          contract.id === id ? applyOfferPatch(contract, patch) : contract,
        ),
      );
      queryClient.setQueryData<Offer>(contractKeys.detail(id), (current) =>
        current ? applyOfferPatch(current, patch) : current,
      );

      return { previousList, previousDetail };
    },
    onError: (_error, { id }, onMutateResult) => {
      toast.error("We couldn't save the change, so it was undone.");
      queryClient.setQueryData(
        contractKeys.list,
        onMutateResult?.previousList,
      );
      queryClient.setQueryData(
        contractKeys.detail(id),
        onMutateResult?.previousDetail,
      );
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: contractKeys.all }),
  });
}

export function useDeleteContract() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: deleteContract,
    onSuccess: (_result, id) => {
      toast.success("Contract deleted.");
      queryClient.removeQueries({ queryKey: contractKeys.detail(id) });
      return queryClient.invalidateQueries({ queryKey: contractKeys.list });
    },
    onError: () =>
      toast.error("We couldn't delete this contract. Try again in a moment."),
  });
}
