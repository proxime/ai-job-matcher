import { api } from "../../lib/api-client.ts";
import type {
  ContractPatch,
  Offer,
  OfferDraft,
  OfferSummary,
} from "./types.ts";

export const listContracts = (): Promise<OfferSummary[]> =>
  api.get("/offers");

export const getContract = (id: string): Promise<Offer> =>
  api.get("/offers/{id}", { params: { path: { id } } });

export const getDraft = (id: string): Promise<OfferDraft> =>
  api.get("/drafts/{id}", { params: { path: { id } } });

export const createContract = (draft: OfferDraft): Promise<Offer> =>
  api.post("/offers", { body: draft });

export const updateContract = (
  id: string,
  patch: ContractPatch,
): Promise<Offer> =>
  api.patch("/offers/{id}", { params: { path: { id } }, body: patch });

export async function deleteContract(id: string): Promise<void> {
  await api.delete("/offers/{id}", { params: { path: { id } } });
}
