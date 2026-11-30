import { Link, useNavigate, useParams } from "react-router";
import { AnalyzeResultView } from "../features/analyze/AnalyzeResultView.tsx";
import {
  useCreateContract,
  useDraft,
} from "../features/contracts/queries.ts";
import { useProfile } from "../features/profile/queries.ts";
import { StateCard } from "../ui/StateCard.tsx";

export function DraftPage() {
  const { draftId = "" } = useParams();
  const draft = useDraft(draftId);
  const createContract = useCreateContract();
  const profile = useProfile();
  const navigate = useNavigate();

  const pageTitle = <title>Briefing – Job Coast</title>;

  if (draft.isPending) {
    return (
      <p role="status" className="text-jc-text-muted">
        {pageTitle}
        Loading the briefing…
      </p>
    );
  }

  if (draft.isError) {
    return (
      <StateCard accent="amber" title="This briefing is no longer here">
        {pageTitle}
        <p className="leading-[1.55] text-jc-text-body">
          Briefings from the extension are kept for two weeks. Open the offer
          again and analyze it once more, or paste its text.
        </p>
        <Link to="/analyze" className="btn-secondary mt-2 self-start">
          Analyze an offer
        </Link>
      </StateCard>
    );
  }

  return (
    <>
      {pageTitle}
      <AnalyzeResultView
        draft={draft.data}
        profile={profile.data}
        saving={createContract.isPending}
        onAccept={(prep) =>
          createContract.mutate(
            { ...draft.data, analysis: { ...draft.data.analysis, prep } },
            { onSuccess: (contract) => navigate(`/contracts/${contract.id}`) },
          )
        }
        onPass={() => navigate("/contracts")}
      />
    </>
  );
}
