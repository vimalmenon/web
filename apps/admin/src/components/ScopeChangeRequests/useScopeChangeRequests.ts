import { useEffect, useRef, useState } from 'react';
import {
  createScopeChangeStories,
  getScopeChangeDecisions,
  getScopeChangeImpact,
  getScopeChangeRequest,
  listScopeChangeRequests,
  resolveScopeChangeDuplicate,
  ScopeTransitionError,
  transitionScopeChangeRequest,
  type ScopeChangeRequestRecord,
  type ScopeChangeStoryInput,
  type ScopeDecisionRecord,
  type ScopeImpactPreview,
} from '../../lib/oracle';

type StoryDraft = { key: number; title: string; description: string; priority: number };

const newStoryDraft = (key: number): StoryDraft => ({
  key,
  title: '',
  description: '',
  priority: 3,
});

export function useScopeChangeRequests() {
  const [requests, setRequests] = useState<ScopeChangeRequestRecord[] | null>(null);
  const [loadingRequests, setLoadingRequests] = useState(true);
  const [listError, setListError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selected, setSelected] = useState<ScopeChangeRequestRecord | null>(null);
  const [decisions, setDecisions] = useState<ScopeDecisionRecord[] | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [detailError, setDetailError] = useState(false);
  const [loadingDecisions, setLoadingDecisions] = useState(false);
  const [decisionsError, setDecisionsError] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [acting, setActing] = useState(false);
  const [reviewer, setReviewer] = useState('');
  const [rationale, setRationale] = useState('');
  const storyKeyRef = useRef(0);
  const [storyDrafts, setStoryDrafts] = useState(() => [newStoryDraft(0)]);
  const [creatingStories, setCreatingStories] = useState(false);
  const [storyError, setStoryError] = useState<string | null>(null);
  const [duplicateReason, setDuplicateReason] = useState('');
  const [resolvingDuplicateKey, setResolvingDuplicateKey] = useState<string | null>(null);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const [impact, setImpact] = useState<ScopeImpactPreview | null>(null);
  const [loadingImpact, setLoadingImpact] = useState(false);
  const [impactError, setImpactError] = useState(false);
  const impactRequestId = useRef(0);

  const mutationPending = acting || creatingStories || resolvingDuplicateKey !== null;
  const isApproved = selected?.status === 'Approved' || selected?.status === 'approved';
  const storiesValid = storyDrafts.every((draft) => draft.title.trim().length > 0);

  const loadRequests = async () => {
    setLoadingRequests(true);
    setListError(false);
    try {
      const next = await listScopeChangeRequests();
      setRequests(next);
      if (selectedId === null && next.length > 0) void selectRequest(next[0].id);
    } catch {
      setListError(true);
    } finally {
      setLoadingRequests(false);
    }
  };

  const loadDecisions = async (id: string) => {
    setLoadingDecisions(true);
    setDecisionsError(false);
    try {
      setDecisions(await getScopeChangeDecisions(id));
    } catch {
      setDecisionsError(true);
    } finally {
      setLoadingDecisions(false);
    }
  };

  const loadImpact = async (id: string) => {
    const requestId = ++impactRequestId.current;
    setLoadingImpact(true);
    setImpactError(false);
    setImpact(null);
    try {
      const next = await getScopeChangeImpact(id);
      if (requestId === impactRequestId.current) setImpact(next);
    } catch {
      if (requestId === impactRequestId.current) setImpactError(true);
    } finally {
      if (requestId === impactRequestId.current) setLoadingImpact(false);
    }
  };

  const selectRequest = async (id: string) => {
    setSelectedId(id);
    setLoadingDetail(true);
    setDetailError(false);
    setActionError(null);
    setStoryDrafts([newStoryDraft(++storyKeyRef.current)]);
    setStoryError(null);
    setDuplicateReason('');
    setDuplicateError(null);
    setImpact(null);
    setImpactError(false);
    void loadImpact(id);
    try {
      const [request] = await Promise.all([getScopeChangeRequest(id), loadDecisions(id)]);
      setSelected(request);
      setReviewer(request.reviewer ?? '');
      setRationale('');
    } catch {
      setDetailError(true);
      setSelected(null);
    } finally {
      setLoadingDetail(false);
    }
  };

  useEffect(() => {
    void loadRequests();
  }, []);

  const act = async (target: string) => {
    if (!selected || mutationPending) return;
    setActing(true);
    setActionError(null);
    try {
      const result = await transitionScopeChangeRequest(selected.id, {
        to_status: target,
        reviewer: reviewer.trim() || undefined,
        rationale: rationale.trim() || undefined,
      });
      if (!result.applied) {
        setActionError(result.error || 'Could not save transition — request state is unchanged.');
      } else {
        setSelected(result.request);
        setReviewer(result.request.reviewer ?? '');
        setRationale('');
        if (result.decision) setDecisions((current) => [...(current ?? []), result.decision!]);
        await Promise.all([loadRequests(), loadDecisions(selected.id)]);
      }
    } catch (error) {
      setActionError(
        error instanceof ScopeTransitionError
          ? error.message
          : 'Could not update the scope change request.'
      );
    } finally {
      setActing(false);
    }
  };

  const handleResolveDuplicate = async (candidateId: string, action: 'dismiss' | 'merge') => {
    if (!selected || mutationPending) return;
    setResolvingDuplicateKey(`${candidateId}:${action}`);
    setDuplicateError(null);
    try {
      const { request, candidate_request } = await resolveScopeChangeDuplicate(
        selected.id,
        candidateId,
        action,
        { reason: duplicateReason.trim() }
      );
      setSelected(request);
      setRequests(
        (current) =>
          current &&
          current.map((item) => {
            if (item.id === request.id) return request;
            if (item.id === candidate_request?.id) return candidate_request;
            return item;
          })
      );
      setDuplicateReason('');
    } catch (error) {
      setDuplicateError(
        error instanceof Error ? error.message : 'Could not resolve duplicate flag.'
      );
    } finally {
      setResolvingDuplicateKey(null);
    }
  };

  const addStoryDraft = () => {
    const draft = newStoryDraft(++storyKeyRef.current);
    setStoryDrafts((drafts) => [...drafts, draft]);
  };

  const removeStoryDraft = (key: number) =>
    setStoryDrafts((drafts) =>
      drafts.length > 1 ? drafts.filter((draft) => draft.key !== key) : drafts
    );

  const updateStoryDraft = (key: number, fields: Partial<Omit<StoryDraft, 'key'>>) =>
    setStoryDrafts((drafts) =>
      drafts.map((draft) => (draft.key === key ? { ...draft, ...fields } : draft))
    );

  const submitStories = async () => {
    if (!selected || !isApproved || !storiesValid || mutationPending) return;
    const stories: ScopeChangeStoryInput[] = storyDrafts.map((draft) => ({
      title: draft.title.trim(),
      description: draft.description.trim(),
      priority: draft.priority,
    }));
    setCreatingStories(true);
    setStoryError(null);
    try {
      const { request } = await createScopeChangeStories(selected.id, stories);
      setSelected(request);
      setStoryDrafts([newStoryDraft(++storyKeyRef.current)]);
      setRequests(
        (current) => current && current.map((item) => (item.id === request.id ? request : item))
      );
    } catch (error) {
      setStoryError(error instanceof Error ? error.message : 'Could not create backlog stories.');
    } finally {
      setCreatingStories(false);
    }
  };

  return {
    requests,
    loadingRequests,
    listError,
    selectedId,
    selected,
    decisions,
    loadingDetail,
    detailError,
    loadingDecisions,
    decisionsError,
    actionError,
    acting,
    reviewer,
    setReviewer,
    rationale,
    setRationale,
    storyDrafts,
    creatingStories,
    storyError,
    duplicateReason,
    setDuplicateReason,
    resolvingDuplicateKey,
    duplicateError,
    mutationPending,
    isApproved,
    storiesValid,
    impact,
    loadingImpact,
    impactError,
    loadRequests,
    loadDecisions,
    loadImpact,
    selectRequest,
    act,
    handleResolveDuplicate,
    addStoryDraft,
    removeStoryDraft,
    updateStoryDraft,
    submitStories,
  };
}
