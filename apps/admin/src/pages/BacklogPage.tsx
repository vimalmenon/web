import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import {
  bulkAssignEpic,
  bulkUpdatePriority,
  checkDuplicateStories,
  createStoryIntake,
  deleteStory,
  getFocus,
  getMainStories,
  getStorySpecs,
  listImprovements,
  pickMainStory,
  pickStory,
  pickUpStory,
  qaReview,
  reorderStory,
  setStorySpecs,
  suggestNext,
  transitionStory,
  updatePriority,
} from '../lib/helios';
import type {
  BacklogItem,
  DuplicateSuggestion,
  Improvement,
  MainStoryChild,
  MainStoryGroup,
  QAReviewInput,
  RankingFactors,
} from '../lib/helios';
import { useStoryFeatures } from '../lib/storyFeatures';
import { DEFAULT_REFRESH_INTERVAL_MS, useAutoRefresh } from '../hooks/useAutoRefresh';
import BacklogReadinessView from '../components/BacklogReadinessView';
import {
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  PageHeader,
  Select,
  Skeleton,
  StoriesNav,
  StoryRow,
  StorySpecs,
  Tabs,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '../components/ui';
import type { StorySpecValues, Tone } from '../components/ui';
import { toSpecDraft } from '../components/ui/StorySpecs';
import { profileLabel } from '../lib/profileLabels';
import {
  DEFAULT_STORY_PROFILE,
  DONE_STATES,
  INTAKE_STATES,
  PROFILE_OPTIONS,
  STATE_TONE,
  STORY_STATE,
  getStoryStateTone,
  type StoryState,
} from '../lib/po';
import { resolveAcceptanceCriteria } from '../lib/qa';
import { summarizeDependencies, type DependencyStoryNode } from '../lib/dependencyReadiness';
import { daysInState } from '../lib/storyAge';
import { needsAttention, storyGaps } from '../lib/storyGaps';
import { derivePendingReason } from '../lib/backlogInsights';
import {
  matchesBacklogFilter,
  useProductOwnerData,
  type BacklogFilter,
} from '../context/ProductOwnerDataContext';

const PRIORITY_FILTERS: { value: 'all' | number; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 1, label: 'Urgent' },
  { value: 2, label: 'High' },
  { value: 3, label: 'Medium' },
  { value: 4, label: 'Low' },
];

const PRIORITY_OPTIONS = [
  { value: '0', label: 'None' },
  { value: '1', label: 'Urgent' },
  { value: '2', label: 'High' },
  { value: '3', label: 'Medium' },
  { value: '4', label: 'Low' },
] as const;

const STATUS_FILTERS = [
  { value: 'active', label: 'Active' },
  { value: 'todo', label: STORY_STATE.TODO },
  { value: 'grooming', label: STORY_STATE.GROOMING },
  { value: 'ready', label: STORY_STATE.READY },
  { value: 'inprogress', label: STORY_STATE.IN_PROGRESS },
  { value: 'inreview', label: STORY_STATE.IN_REVIEW },
  { value: 'blocked', label: STORY_STATE.BLOCKED },
  { value: 'all', label: 'All' },
  { value: 'done', label: STORY_STATE.DONE },
] as const;

const TRIAGE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'needs-triage', label: 'Needs triage' },
] as const;

const VIEW_OPTIONS = [
  { value: 'list', label: 'List' },
  { value: 'board', label: 'Board' },
  { value: 'grouped', label: 'By main story' },
  { value: 'readiness', label: 'Readiness' },
  { value: 'epics', label: 'By epic' },
] as const;

const PAGE_SIZE = 10;
const TOP_N = 20;
const EMPTY_SPECS: StorySpecValues = {
  acceptance_criteria: '',
  test_notes: '',
  copilot_prompt: '',
  blocked_by: [],
  test_evidence: [],
};
const REVIEW_TEXTAREA_CLASS =
  'mt-1 min-h-20 w-full resize-y rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none';

export { resolveAcceptanceCriteria };

function isHttpUrl(value: string): boolean {
  if (!/^https?:\/\/[^/\\\s]/i.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

/** Return a new array with `fromId` moved to just before `toId` (end when null). */
export function moveItemBefore(
  items: BacklogItem[],
  fromId: string,
  toId: string | null
): BacklogItem[] {
  if (fromId === toId) return [...items];

  const fromIndex = items.findIndex((item) => item.identifier === fromId);
  if (fromIndex === -1) return [...items];

  const result = [...items];
  const [item] = result.splice(fromIndex, 1);
  const targetIndex =
    toId === null ? result.length : result.findIndex((entry) => entry.identifier === toId);

  if (targetIndex === -1) return [...items];

  result.splice(targetIndex, 0, item);
  return result;
}

/**
 * Stable-partition `stories` into the suggest-next pickup order: stories whose
 * identifier appears in `pickupOrder` are ordered first (by that order), and any
 * remaining (non-pickup, e.g. Blocked/unpickable) stories are appended AFTER the
 * ordered set in their original fetched order. Never drops a story; O(n) via a Map.
 */
export function orderByPickup(stories: BacklogItem[], pickupOrder: string[]): BacklogItem[] {
  if (pickupOrder.length === 0) return [...stories];
  const index = new Map(pickupOrder.map((identifier, position) => [identifier, position]));
  const picked = stories.filter((item) => index.has(item.identifier));
  const rest = stories.filter((item) => !index.has(item.identifier));
  picked.sort((a, b) => (index.get(a.identifier) ?? 0) - (index.get(b.identifier) ?? 0));
  return [...picked, ...rest];
}

export interface EpicRollupChild {
  identifier: string;
  title: string;
  state: string | null;
  priority: number | null;
}

export interface EpicRollupGroup {
  identifier: string;
  title: string;
  total: number;
  done: number;
  in_progress: number;
  grooming: number;
  blocked: number;
  children: EpicRollupChild[];
}

export function buildEpicRollup(items: BacklogItem[]): EpicRollupGroup[] {
  const titles = new Map<string, string>();
  const childrenByEpic = new Map<string, EpicRollupChild[]>();
  const unparented: EpicRollupChild[] = [];

  for (const { identifier, title, state, priority, parent } of items) {
    if (identifier) titles.set(identifier, title);
    const child = { identifier, title, state, priority };
    if (parent) {
      const children = childrenByEpic.get(parent) ?? [];
      if (identifier) children.push(child);
      childrenByEpic.set(parent, children);
    } else if (identifier && parent == null) {
      unparented.push(child);
    }
  }

  const groups = [...childrenByEpic].sort(([a], [b]) => a.localeCompare(b));
  const standalone = unparented.filter(({ identifier }) => !childrenByEpic.has(identifier));
  if (standalone.length > 0) groups.push(['', standalone]);

  return groups.map(([identifier, children]) => {
    children.sort((a, b) => a.identifier.localeCompare(b.identifier));
    return {
      identifier,
      title: identifier ? (titles.get(identifier) ?? identifier) : 'No epic',
      total: children.length,
      done: children.filter(({ state }) => DONE_STATES.has(state ?? '')).length,
      in_progress: children.filter(({ state }) => state === STORY_STATE.IN_PROGRESS).length,
      grooming: children.filter(({ state }) => state === STORY_STATE.GROOMING).length,
      blocked: children.filter(({ state }) => state === STORY_STATE.BLOCKED).length,
      children,
    };
  });
}

function EpicRollupView({ groups }: { groups: EpicRollupGroup[] }) {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  if (groups.length === 0) return <EmptyNote>No epic rollup data yet.</EmptyNote>;

  const toggle = (key: string) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      {groups.map((group) => {
        const key = group.identifier || 'no-epic';
        const isExpanded = expanded.has(key);
        return (
          <Card
            key={key}
            as="section"
            aria-label={group.identifier ? `${group.identifier} epic rollup` : 'No epic rollup'}
            className="min-w-0"
          >
            <button
              type="button"
              onClick={() => toggle(key)}
              aria-expanded={isExpanded}
              aria-controls={`${key}-children`}
              className="flex w-full items-start justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <h4 className="break-words wrap-anywhere text-sm font-semibold text-foreground">
                  {group.identifier ? (
                    <>
                      <strong>{group.identifier}</strong> {group.title}
                    </>
                  ) : (
                    <strong>No epic</strong>
                  )}
                </h4>
                <span className="text-xs text-muted">
                  {group.done}/{group.total} done
                </span>
              </div>
              <ChevronDown
                aria-hidden="true"
                className={`h-4 w-4 shrink-0 text-muted transition-transform ${isExpanded ? '' : '-rotate-90'}`}
              />
            </button>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge tone="success">
                {STORY_STATE.DONE}: {group.done}
              </Badge>
              <Badge tone="info">
                {STORY_STATE.IN_PROGRESS}: {group.in_progress}
              </Badge>
              <Badge tone="info">
                {STORY_STATE.GROOMING}: {group.grooming}
              </Badge>
              <Badge tone="danger">
                {STORY_STATE.BLOCKED}: {group.blocked}
              </Badge>
            </div>
            <div
              role="progressbar"
              aria-label={`${group.identifier || 'No epic'} completion`}
              aria-valuemin={0}
              aria-valuemax={group.total}
              aria-valuenow={group.done}
              className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-muted"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${group.total ? (group.done / group.total) * 100 : 0}%` }}
              />
            </div>
            {isExpanded && (
              <ul id={`${key}-children`} className="mt-3 space-y-1">
                {group.children.map((child) => (
                  <li
                    key={child.identifier}
                    className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <span className="min-w-0 break-words wrap-anywhere text-sm">
                      <strong>{child.identifier}</strong> {child.title}
                    </span>
                    <Badge
                      tone={getStoryStateTone(child.state) ?? 'neutral'}
                      wrap
                      className="self-start sm:self-center"
                    >
                      {child.state || 'Unknown'}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        );
      })}
    </div>
  );
}

function DependencyBadges({
  item,
  blockedBy,
  blocks,
  storyById,
  showStatus,
}: {
  item: DependencyStoryNode;
  blockedBy: Map<string, string[]>;
  blocks: Map<string, string[]>;
  storyById: Map<string, DependencyStoryNode>;
  showStatus: boolean;
}) {
  const summary = summarizeDependencies(item, blockedBy, blocks, storyById);
  const blocked = summary.blockedBy;
  const blocking = summary.blocks;
  const statusBadge =
    showStatus && summary.status !== 'none' ? (
      <Badge tone={summary.status === 'blocked' ? 'danger' : 'success'}>
        {summary.status === 'blocked' ? STORY_STATE.BLOCKED : STORY_STATE.READY}
      </Badge>
    ) : null;
  if (!statusBadge && !blocked.length && !blocking.length) return null;

  return (
    <div
      className="flex flex-wrap gap-1.5"
      role="group"
      aria-label={`Dependency readiness for ${item.identifier}`}
    >
      {statusBadge}
      {blocked.length > 0 && (
        <Badge tone="warning" wrap>
          Blocked by {blocked.join(', ')}
        </Badge>
      )}
      {summary.crossEpicBlockedBy.length > 0 && (
        <Badge tone="warning" wrap>
          Cross-epic: {summary.crossEpicBlockedBy.join(', ')}
        </Badge>
      )}
      {blocking.length > 0 && (
        <Badge tone="info" wrap>
          Blocks {blocking.join(', ')}
        </Badge>
      )}
      {summary.crossEpicBlocks.length > 0 && (
        <Badge tone="info" wrap>
          Cross-epic blocks: {summary.crossEpicBlocks.join(', ')}
        </Badge>
      )}
    </div>
  );
}

function GapFlags({ item: { parent, priority, description } }: { item: BacklogItem }) {
  const gaps = storyGaps({ parent, priority, description });
  if (!needsAttention(gaps)) return null;

  return (
    <div className="flex flex-wrap gap-1.5">
      {gaps.missingEpic && <Badge tone="warning">No epic</Badge>}
      {gaps.missingPriority && <Badge tone="warning">Missing priority</Badge>}
      {gaps.missingAcceptanceCriteria && <Badge tone="warning">Missing acceptance criteria</Badge>}
    </div>
  );
}

function MetaPill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full bg-surface-muted px-2 py-1">{children}</span>;
}

function BacklogEmptyState({
  activeFilters,
  onClearFilters,
  onRunGrooming,
  onOpenGenerator,
  onViewInProgress,
}: {
  activeFilters: { label: string; value: string }[];
  onClearFilters: () => void;
  onRunGrooming: () => void;
  onOpenGenerator: () => void;
  onViewInProgress: () => void;
}) {
  const actionClassName = 'min-h-11 w-full sm:w-auto';

  return (
    <section aria-live="polite" className="w-full max-w-full text-center">
      {activeFilters.length > 0 ? (
        <EmptyNote
          actions={
            <Button variant="outline" className={actionClassName} onClick={onClearFilters}>
              Clear filters
            </Button>
          }
        >
          <p className="min-w-0 break-words wrap-anywhere">No stories match the current filter.</p>
          <p className="mt-2 min-w-0 break-words wrap-anywhere">
            Active filters:{' '}
            {activeFilters.map(({ label, value }) => `${label}: ${value}`).join(' · ')}
          </p>
          <div className="mt-2 flex min-w-0 flex-wrap items-center justify-center gap-2 break-words">
            {activeFilters.map(({ label, value }) => (
              <Badge
                key={label}
                tone="neutral"
                wrap
                className="min-w-0 whitespace-normal break-words"
              >
                {`${label}: ${value}`}
              </Badge>
            ))}
          </div>
        </EmptyNote>
      ) : (
        <EmptyNote
          actions={
            <>
              <Button variant="primary" className={actionClassName} onClick={onRunGrooming}>
                Run grooming pass
              </Button>
              <Button variant="outline" className={actionClassName} onClick={onOpenGenerator}>
                Open story generator
              </Button>
              <Button variant="ghost" className={actionClassName} onClick={onViewInProgress}>
                View in-progress stories
              </Button>
            </>
          }
        >
          <h3 className="text-base sm:text-lg font-semibold">No stories yet</h3>
          <p className="text-sm leading-relaxed text-muted">
            Create or import a story with the story generator to get started, or run the grooming
            pass to break down existing work.
          </p>
        </EmptyNote>
      )}
    </section>
  );
}

function rankingFactorLines(
  factors: RankingFactors
): { key: string; label: string; tone: Tone; text: string }[] {
  const lines: { key: string; label: string; tone: Tone; text: string }[] = [];

  if (factors.ready) {
    lines.push({
      key: 'ready',
      label: STORY_STATE.READY,
      tone: 'success',
      text: 'Unblocked — ready and eligible for pickup',
    });
  }
  if (factors.ux) {
    lines.push({
      key: 'ux',
      label: 'UX',
      tone: 'success',
      text: 'UX story — prioritised ahead of feature stories',
    });
  }
  if (factors.focus_match) {
    lines.push({
      key: 'focus',
      label: 'Focus',
      tone: 'info',
      text: 'Matches the active focus area',
    });
  }
  if (factors.started_main_story) {
    lines.push({
      key: 'main',
      label: 'Main story',
      tone: 'info',
      text: 'Part of a started main story — finish it before starting new work',
    });
  }

  const { profile, allocation_weight: allocationWeight, age_days: ageDays } = factors;
  const allocation = profile
    ? `${profileLabel(profile)}${allocationWeight != null ? ` (${allocationWeight}%)` : ''}`
    : 'Neutral bucket';
  lines.push({ key: 'alloc', label: 'Allocation', tone: 'neutral', text: allocation });

  if (typeof ageDays === 'number') {
    lines.push({
      key: 'age',
      label: 'Age',
      tone: 'neutral',
      text: `${ageDays} ${ageDays === 1 ? 'day' : 'days'} in backlog`,
    });
  }

  return lines;
}

function WhyNextFactors({ factors, rank }: { factors: RankingFactors; rank: number }) {
  const [open, setOpen] = useState(false);
  const lines = rankingFactorLines(factors);

  if (lines.length === 0) return <EmptyNote>No ranking factors available</EmptyNote>;

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={open ? `why-next-${rank}` : undefined}
        onClick={() => setOpen((previous) => !previous)}
        className="flex min-h-11 min-w-11 items-center gap-1 rounded text-sm text-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
      >
        <ChevronDown
          aria-hidden
          className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`}
        />
        Why this is next
      </button>
      {open && (
        <div id={`why-next-${rank}`} className="mt-2 w-full max-w-full">
          <ul className="flex flex-col gap-2">
            {lines.map((line) => (
              <li key={line.key} className="flex flex-wrap items-start gap-2">
                <Badge tone={line.tone} className="shrink-0">
                  {line.label}
                </Badge>
                <span className="min-w-0 break-words text-sm leading-relaxed text-muted">
                  {line.text}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

export default function BacklogPage() {
  const navigate = useNavigate();
  const { key: locationKey, pathname, search: locationSearch, hash: locationHash } = useLocation();
  const [searchParams] = useSearchParams();
  const statusParam = searchParams.get('status');
  const viewParam = searchParams.get('view');
  const epicParam = searchParams.get('epic');
  const targetId = new URLSearchParams(locationSearch).get('story');
  const revealedLocation = useRef<string | undefined>(undefined);
  const {
    backlog,
    setBacklog,
    dependencyMaps,
    dependenciesLoaded,
    dates,
    loadingBacklog,
    error,
    setError,
    expandedId,
    setExpandedId,
    backlogFilter,
    setBacklogFilter,
    priorityFilter,
    setPriorityFilter,
    view,
    setView,
    page,
    setPage,
    refreshBacklog: refreshBacklogItems,
    loadDependencies,
  } = useProductOwnerData();
  useEffect(() => {
    const matched = STATUS_FILTERS.find((option) => option.value === statusParam);
    setBacklogFilter((matched?.value ?? 'active') as BacklogFilter);
    setPage(0);
  }, [statusParam, setBacklogFilter, setPage]);
  useEffect(() => {
    if (viewParam === 'readiness' || viewParam === 'epics') setView(viewParam);
  }, [viewParam, setView]);
  useEffect(() => {
    if (epicParam === null) return;
    setEpicFilterState(epicParam);
  }, [epicParam]);
  useEffect(() => {
    if (view === 'readiness' && !loadingBacklog && locationHash === '#coverage') {
      document.getElementById('coverage-gaps')?.scrollIntoView?.({ block: 'start' });
    }
  }, [view, loadingBacklog, locationHash]);
  const [mainStories, setMainStories] = useState<MainStoryGroup[]>([]);
  const [mainStoriesError, setMainStoriesError] = useState(false);
  const [focusArea, setFocusArea] = useState<string | null>(null);
  const [focusLoading, setFocusLoading] = useState(true);
  const [improvements, setImprovements] = useState<Improvement[]>([]);
  const [improvementsLoading, setImprovementsLoading] = useState(true);
  const mainStoriesRequestId = useRef(0);
  const [epicFilter, setEpicFilterState] = useState(() => epicParam ?? 'all');
  const setEpicFilter = useCallback(
    (value: string) => {
      setEpicFilterState(value);
      const params = new URLSearchParams(locationSearch);
      if (value === 'all') {
        params.delete('epic');
      } else {
        params.set('epic', value);
      }
      const next = params.toString();
      navigate({ pathname, search: next ? `?${next}` : '' }, { replace: true });
    },
    [locationSearch, navigate, pathname]
  );
  const [triageFilter, setTriageFilter] = useState('all');
  const [ticketSearch, setTicketSearch] = useState('');
  const [retiring, setRetiring] = useState<string | null>(null);
  const [pickingUpId, setPickingUpId] = useState<string | null>(null);
  const [pickUpError, setPickUpError] = useState<string | null>(null);
  const [pickUpNotice, setPickUpNotice] = useState<string | null>(null);
  const [preBlockState, setPreBlockState] = useState<Record<string, string>>({});
  const [updatingPriority, setUpdatingPriority] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [bulkPriority, setBulkPriority] = useState('');
  const [bulkEpic, setBulkEpic] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);
  const [bulkNotice, setBulkNotice] = useState<string | null>(null);
  const [bulkErrors, setBulkErrors] = useState<string[]>([]);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);
  const [specDraft, setSpecDraft] = useState(EMPTY_SPECS);
  const [loadingSpecs, setLoadingSpecs] = useState(false);
  const [savingSpecs, setSavingSpecs] = useState(false);
  const [qaSnapshot, setQaSnapshot] = useState<{
    identifier: string;
    token?: string | null;
    description?: string | null;
  } | null>(null);
  const [qaFeedback, setQaFeedback] = useState<{
    verdict: QAReviewInput['verdict'];
    findings: string;
    evidence: string[];
    reviewer?: string | null;
    reviewed_at?: string | null;
  } | null>(null);
  const [qaFindings, setQaFindings] = useState('');
  const [qaEvidence, setQaEvidence] = useState('');
  const [qaEvidenceRequired, setQaEvidenceRequired] = useState(false);
  const [qaSubmitting, setQaSubmitting] = useState(false);
  const qaEvidenceLinks = qaEvidence
    .split(/[,\n]/)
    .map((link) => link.trim())
    .filter(Boolean);
  const qaInvalidEvidence = qaEvidenceLinks.filter((link) => !isHttpUrl(link));
  const qaEvidenceError =
    qaInvalidEvidence.length > 0
      ? 'QA evidence links must be absolute http(s) URLs.'
      : qaEvidenceRequired && qaEvidenceLinks.length === 0
        ? 'Add a QA evidence link before signing off.'
        : '';
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [intakeTitle, setIntakeTitle] = useState('');
  const [intakeDescription, setIntakeDescription] = useState('');
  const [intakeAcceptanceCriteria, setIntakeAcceptanceCriteria] = useState('');
  const [intakePriority, setIntakePriority] = useState(3);
  const [intakeEpic, setIntakeEpic] = useState('');
  const [intakeState, setIntakeState] = useState<StoryState>(STORY_STATE.BACKLOG);
  const [intakeProfile, setIntakeProfile] = useState(DEFAULT_STORY_PROFILE);
  const [submittingIntake, setSubmittingIntake] = useState(false);
  const [duplicateSuggestions, setDuplicateSuggestions] = useState<DuplicateSuggestion[]>([]);
  const [checkingDuplicates, setCheckingDuplicates] = useState(false);
  const duplicateCheckId = useRef(0);
  const { featureFor } = useStoryFeatures();
  const pickup = useAutoRefresh(async () => suggestNext(), {
    intervalMs: DEFAULT_REFRESH_INTERVAL_MS,
  });
  const pickupOrder = pickup.data?.backlog.map((item) => item.identifier) ?? [];
  const suggestNextFocusMapped = pickup.data?.focus_mapped !== false;
  const suggestFactorsById = new Map(
    (pickup.data?.backlog ?? [])
      .filter((item) => item.factors != null)
      .map((item) => [item.identifier, item.factors as RankingFactors] as const)
  );
  const pickupSnapshotCount = pickup.data?.backlog.length ?? 0;
  const totalAvailable =
    typeof pickup.data?.total_available === 'number'
      ? pickup.data.total_available
      : Number(pickup.data?.total_available ?? 0);
  const pickupTruncated = pickup.data?.backlog_truncated === true;
  const detailsRef = useRef<HTMLDetailsElement>(null);

  const loadSuggestNext = () => pickup.refresh();

  useEffect(() => {
    setSelectedIds((previous) => {
      if (previous.size === 0) return previous;
      const available = new Set(backlog.map((item) => item.identifier));
      const next = new Set([...previous].filter((identifier) => available.has(identifier)));
      return next.size === previous.size ? previous : next;
    });
  }, [backlog]);

  const loadMainStories = useCallback(async () => {
    const requestId = ++mainStoriesRequestId.current;
    try {
      const groups = await getMainStories();
      if (requestId !== mainStoriesRequestId.current) return;
      setMainStories(groups);
      setMainStoriesError(false);
    } catch {
      if (requestId !== mainStoriesRequestId.current) return;
      setMainStoriesError(true);
      setError(true);
    }
  }, [setError]);

  useEffect(() => {
    void loadMainStories();
  }, [loadMainStories]);

  useEffect(() => {
    let cancelled = false;
    setFocusLoading(true);
    getFocus()
      .then((focus) => {
        if (!cancelled) setFocusArea(focus);
      })
      .catch(() => {
        if (!cancelled) setFocusArea(null);
      })
      .finally(() => {
        if (!cancelled) setFocusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    setImprovementsLoading(true);
    listImprovements({ status: 'proposed,approved', limit: 50 })
      .then((response) => {
        if (!cancelled) setImprovements(response.items);
      })
      .catch(() => {
        if (!cancelled) setImprovements([]);
      })
      .finally(() => {
        if (!cancelled) setImprovementsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!targetId) {
      revealedLocation.current = undefined;
      return;
    }
    if (loadingBacklog || revealedLocation.current === locationKey) return;
    const target = backlog.find((item) => item.identifier === targetId);
    if (!target) return;

    const filter = target.state === STORY_STATE.IN_REVIEW ? 'inreview' : 'all';
    const index = backlog
      .filter((item) => matchesBacklogFilter(item, filter))
      .findIndex((item) => item.identifier === targetId);
    revealedLocation.current = locationKey;
    setTicketSearch('');
    setBacklogFilter(filter);
    setPriorityFilter('all');
    setView('list');
    setPage(Math.floor(index / PAGE_SIZE));
    setExpandedId(targetId);
  }, [
    backlog,
    loadingBacklog,
    locationKey,
    targetId,
    setBacklogFilter,
    setPriorityFilter,
    setView,
    setPage,
    setExpandedId,
  ]);

  const refreshBacklog = async () => {
    await Promise.all([refreshBacklogItems(), loadMainStories()]);
  };

  useEffect(() => {
    setSpecDraft(EMPTY_SPECS);
    setQaSnapshot(null);
    setQaFeedback(null);
    setQaFindings('');
    setQaEvidence('');
    setQaEvidenceRequired(false);
    if (expandedId === null) return;

    let cancelled = false;
    setLoadingSpecs(true);

    void getStorySpecs(expandedId)
      .then((storySpecs) => {
        if (cancelled) return;
        setSpecDraft(toSpecDraft(storySpecs));
        setQaSnapshot({
          identifier: storySpecs.identifier,
          token: storySpecs.qa_submission_token,
          description: storySpecs.qa_story_description,
        });
        setQaEvidence((storySpecs.test_evidence ?? []).join('\n'));
        if (storySpecs.qa_verdict) {
          setQaFeedback({
            verdict: storySpecs.qa_verdict,
            findings: storySpecs.qa_findings ?? '',
            evidence: storySpecs.qa_evidence ?? [],
            reviewer: storySpecs.qa_reviewer,
            reviewed_at: storySpecs.qa_reviewed_at,
          });
        }
      })
      .catch(() => {
        if (!cancelled) setError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingSpecs(false);
      });

    return () => {
      cancelled = true;
    };
  }, [expandedId]);

  useEffect(() => {
    const title = intakeTitle.trim();
    const id = ++duplicateCheckId.current;
    if (title.length < 3) {
      setDuplicateSuggestions([]);
      setCheckingDuplicates(false);
      return;
    }
    setCheckingDuplicates(true);
    const timer = setTimeout(async () => {
      try {
        const suggestions = await checkDuplicateStories(title, intakeDescription.trim());
        if (id === duplicateCheckId.current) setDuplicateSuggestions(suggestions);
      } catch {
        if (id === duplicateCheckId.current) setDuplicateSuggestions([]);
      } finally {
        if (id === duplicateCheckId.current) setCheckingDuplicates(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [intakeTitle, intakeDescription]);

  const onDeleteStory = async (identifier: string) => {
    if (!window.confirm(`Delete ${identifier}? This permanently removes the story.`)) return;
    setRetiring(identifier);
    setError(false);
    try {
      await deleteStory(identifier);
      setExpandedId(null);
      await refreshBacklog();
      void loadSuggestNext();
    } catch {
      setError(true);
    } finally {
      setRetiring(null);
    }
  };

  const onPickStory = async (identifier: string) => {
    setRetiring(identifier);
    setError(false);
    try {
      await pickStory(identifier);
      setExpandedId(null);
      await refreshBacklog();
      void loadSuggestNext();
    } catch {
      setError(true);
    } finally {
      setRetiring(null);
    }
  };

  const onPickMainStory = async (identifier: string) => {
    setRetiring(identifier);
    setError(false);
    try {
      await pickMainStory(identifier);
      setExpandedId(null);
      await refreshBacklog();
      void loadSuggestNext();
    } catch {
      setError(true);
    } finally {
      setRetiring(null);
    }
  };

  const onTransition = async (identifier: string, state: string) => {
    setRetiring(identifier);
    setError(false);
    try {
      if (state === STORY_STATE.TODO) {
        setPickingUpId(identifier);
        setPickUpError(null);
        setPickUpNotice(null);
        const result = await pickUpStory(identifier, {
          state: { getBacklog: () => backlog, setBacklog },
        });
        if (!result.ok) {
          setPickUpError(result.error);
          return;
        }
        setPickUpNotice(`Moved ${result.identifier} to ${STORY_STATE.TODO}.`);
      } else {
        await transitionStory(identifier, state);
      }
      setExpandedId(null);
      await refreshBacklog();
      void loadSuggestNext();
    } catch {
      setError(true);
    } finally {
      if (state === STORY_STATE.TODO) setPickingUpId(null);
      setRetiring(null);
    }
  };

  const onQaReview = async (identifier: string, verdict: QAReviewInput['verdict']) => {
    if (qaSnapshot?.identifier !== identifier || qaSnapshot.token === null || savingSpecs) return;
    if (verdict === 'pass' && (qaEvidenceLinks.length === 0 || qaInvalidEvidence.length > 0)) {
      setQaEvidenceRequired(true);
      return;
    }
    setQaSubmitting(true);
    setError(false);
    try {
      await qaReview(identifier, {
        verdict,
        findings: qaFindings.trim(),
        evidence: qaEvidenceLinks,
        submission_token: qaSnapshot.token,
      });
      setExpandedId(null);
      await refreshBacklog();
      void loadSuggestNext();
    } catch {
      setError(true);
    } finally {
      setQaSubmitting(false);
    }
  };

  const onPriorityChange = async (identifier: string, priority: number) => {
    setUpdatingPriority(identifier);
    setError(false);
    try {
      await updatePriority(identifier, priority);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setUpdatingPriority(null);
    }
  };

  const onSaveSpecs = async (identifier: string) => {
    setSavingSpecs(true);
    setError(false);

    try {
      const saved = await setStorySpecs(identifier, specDraft);
      setSpecDraft(toSpecDraft(saved));
      if (qaSnapshot?.identifier === identifier && qaSnapshot.token && !saved.qa_submission_token) {
        setExpandedId(null);
        await refreshBacklog();
      }
      await loadDependencies();
    } catch {
      setError(true);
    } finally {
      setSavingSpecs(false);
    }
  };

  const onSubmitForReview = async (identifier: string) => {
    setRetiring(identifier);
    setSavingSpecs(true);
    setError(false);
    try {
      setSpecDraft(toSpecDraft(await setStorySpecs(identifier, specDraft)));
      await transitionStory(identifier, STORY_STATE.IN_REVIEW);
      setExpandedId(null);
      await refreshBacklog();
      void loadSuggestNext();
    } catch {
      setError(true);
    } finally {
      setSavingSpecs(false);
      setRetiring(null);
    }
  };

  const onSubmitIntake = async () => {
    const title = intakeTitle.trim();
    const acceptanceCriteria = intakeAcceptanceCriteria.trim();
    if (!title || !acceptanceCriteria) return;
    setSubmittingIntake(true);
    setError(false);
    try {
      await createStoryIntake({
        title,
        description: intakeDescription.trim(),
        acceptanceCriteria,
        priority: intakePriority,
        parent: intakeEpic || null,
        state: intakeState,
        profile: intakeProfile,
      });
      setIntakeTitle('');
      setIntakeDescription('');
      setIntakeAcceptanceCriteria('');
      setDuplicateSuggestions([]);
      setIntakePriority(3);
      setIntakeEpic('');
      setIntakeState(STORY_STATE.BACKLOG);
      setIntakeProfile(DEFAULT_STORY_PROFILE);
      setIntakeOpen(false);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setSubmittingIntake(false);
    }
  };

  const handleDrop = async (targetIdentifier: string) => {
    if (draggingId === null || draggingId === targetIdentifier) {
      setDraggingId(null);
      setOverId(null);
      return;
    }

    setBacklog(moveItemBefore(backlog, draggingId, targetIdentifier));

    try {
      setError(false);
      await reorderStory(draggingId, targetIdentifier);
      await refreshBacklog();
    } catch {
      setError(true);
    } finally {
      setDraggingId(null);
      setOverId(null);
    }
  };

  const onReorderPointerDown = (
    event: React.PointerEvent<HTMLButtonElement>,
    identifier: string
  ) => {
    event.preventDefault();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    setDraggingId(identifier);
    setOverId(null);
  };

  const onReorderPointerMove = (
    event: React.PointerEvent<HTMLButtonElement>,
    identifier: string
  ) => {
    if (draggingId !== identifier) return;
    const storyId = document
      .elementFromPoint?.(event.clientX, event.clientY)
      ?.closest<HTMLElement>('[data-story-id]')?.dataset.storyId;
    setOverId(storyId && storyId !== identifier ? storyId : null);
  };

  const onReorderPointerUp = async (identifier: string) => {
    if (overId && overId !== identifier) {
      await handleDrop(overId);
    } else {
      setDraggingId(null);
      setOverId(null);
    }
  };

  const onReorderPointerCancel = () => {
    setDraggingId(null);
    setOverId(null);
  };

  const onReorderKeyDown = async (
    event: React.KeyboardEvent<HTMLButtonElement>,
    identifier: string
  ) => {
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;

    event.preventDefault();
    const index = backlog.findIndex((item) => item.identifier === identifier);
    if (index === -1) return;

    const beforeIdentifier =
      event.key === 'ArrowUp'
        ? backlog[index - 1]?.identifier
        : (backlog[index + 2]?.identifier ?? null);

    if (event.key === 'ArrowUp' && beforeIdentifier === undefined) return;

    setBacklog(moveItemBefore(backlog, identifier, beforeIdentifier ?? null));

    try {
      setError(false);
      await reorderStory(identifier, beforeIdentifier ?? null);
      await refreshBacklog();
    } catch {
      setError(true);
    }
  };

  const epicRollupGroups = view === 'epics' ? buildEpicRollup(backlog) : [];
  const epicIds = new Set(
    backlog.map((item) => item.parent).filter((p): p is string => Boolean(p))
  );
  const epicOptions = backlog
    .filter((item) => epicIds.has(item.identifier))
    .sort((a, b) => a.identifier.localeCompare(b.identifier));
  const epicFilterOptions = [
    { value: 'all', label: 'All' },
    ...epicOptions.map((epic) => ({
      value: epic.identifier,
      label: `${epic.identifier} — ${epic.title}`,
    })),
  ];
  const intakeProfileOptions = PROFILE_OPTIONS.map(({ value }) => ({
    value,
    label: profileLabel(value),
  }));

  const needsTriage = triageFilter === 'needs-triage';
  const triageFilterLabel =
    TRIAGE_FILTERS.find((option) => option.value === triageFilter)?.label ?? triageFilter;
  const hasActiveFilters =
    ticketSearch.trim() !== '' ||
    priorityFilter !== 'all' ||
    epicFilter !== 'all' ||
    needsTriage ||
    (backlogFilter !== 'active' && backlogFilter !== 'all');
  const activeFilters: { label: string; value: string }[] = [];
  if (backlogFilter !== 'active' && backlogFilter !== 'all') {
    activeFilters.push({
      label: 'Status',
      value:
        STATUS_FILTERS.find((option) => option.value === backlogFilter)?.label ?? backlogFilter,
    });
  }
  if (priorityFilter !== 'all') {
    activeFilters.push({
      label: 'Priority',
      value:
        PRIORITY_FILTERS.find((option) => option.value === priorityFilter)?.label ??
        String(priorityFilter),
    });
  }
  if (epicFilter !== 'all') {
    activeFilters.push({
      label: 'Epic',
      value: epicFilterOptions.find((option) => option.value === epicFilter)?.label ?? epicFilter,
    });
  }
  if (needsTriage) {
    activeFilters.push({ label: 'Needs triage', value: 'On' });
  }
  if (ticketSearch.trim() !== '') {
    activeFilters.push({ label: 'Search', value: ticketSearch.trim() });
  }

  const clearFilters = () => {
    setTicketSearch('');
    setPriorityFilter('all');
    setEpicFilterState('all');
    setTriageFilter('all');
    setBacklogFilter('active');
    const params = new URLSearchParams(locationSearch);
    const filterKeys = ['status', 'epic', 'priority', 'q', 'search'];
    if (filterKeys.some((key) => params.has(key))) {
      for (const key of filterKeys) params.delete(key);
      const next = params.toString();
      navigate({ pathname, search: next ? `?${next}` : '' }, { replace: true });
    }
  };

  const emptyState =
    error || mainStoriesError ? null : (
      <BacklogEmptyState
        activeFilters={activeFilters}
        onClearFilters={clearFilters}
        onRunGrooming={() => navigate('/stories/readiness')}
        onOpenGenerator={() => navigate('/stories/create')}
        onViewInProgress={() => {
          setBacklogFilter('inprogress');
          setPage(0);
        }}
      />
    );

  const search = ticketSearch.toLowerCase().replace(/[\s-]+/g, '');
  const matchesFilters = (
    item: MainStoryChild & { parent?: string | null; description?: string | null }
  ) => {
    if (!matchesBacklogFilter(item, backlogFilter)) return false;
    if (needsTriage) {
      const { parent, priority, description } = item;
      const { missingEpic, missingPriority } = storyGaps({
        parent,
        priority,
        description,
      });
      if (!matchesBacklogFilter(item, 'active') || (!missingEpic && !missingPriority)) {
        return false;
      }
    }
    if (epicFilter !== 'all' && (item.parent ?? null) !== epicFilter) return false;
    if (priorityFilter !== 'all' && item.priority !== priorityFilter) return false;
    if (
      !item.identifier
        .toLowerCase()
        .replace(/[\s-]+/g, '')
        .includes(search)
    )
      return false;
    return true;
  };
  let filteredBacklog = backlog.filter(matchesFilters);

  if (backlogFilter === 'done') {
    filteredBacklog.sort((a, b) => {
      const aCompleted = Date.parse(a.completed_at ?? '');
      const bCompleted = Date.parse(b.completed_at ?? '');
      if (Number.isNaN(aCompleted)) return Number.isNaN(bCompleted) ? 0 : 1;
      if (Number.isNaN(bCompleted)) return -1;
      return bCompleted - aCompleted;
    });
  }

  if (backlogFilter === 'active') {
    filteredBacklog = orderByPickup(filteredBacklog, pickupOrder);
  }

  // Compute pending stories in the active focus area
  const pendingInFocus = focusArea
    ? backlog.filter((item) => {
        const feature = featureFor(item.identifier);
        if (feature !== focusArea) return false;
        // Only show stories that are not yet pickable (not in Ready state)
        return item.state !== STORY_STATE.READY && !DONE_STATES.has(item.state ?? '');
      })
    : [];

  // Compute UI/UX and code improvements
  const uiUxImprovements = improvements.filter((imp) => {
    const titleLower = imp.title.toLowerCase();
    return ['ux', 'ui', 'user experience', 'interface', 'design'].some((kw) =>
      titleLower.includes(kw)
    );
  });

  const codeImprovements = improvements.filter((imp) => {
    const titleLower = imp.title.toLowerCase();
    return ['code', 'refactor', 'test', 'bug', 'performance', 'optimization'].some((kw) =>
      titleLower.includes(kw)
    );
  });

  const ageNow = new Date();
  const pageCount = Math.ceil(filteredBacklog.length / PAGE_SIZE);
  const currentPage = pageCount === 0 ? 0 : Math.min(page, pageCount - 1);
  const pageStart = currentPage * PAGE_SIZE;
  const paginatedBacklog = filteredBacklog.slice(pageStart, pageStart + PAGE_SIZE);
  const goToPage = (next: number) => {
    if (detailsRef.current) detailsRef.current.open = false;
    setPage(next);
  };

  const backlogById = new Map(backlog.map((item) => [item.identifier, item]));
  const pageSelectableIds = paginatedBacklog
    .filter((item) => !DONE_STATES.has(item.state ?? ''))
    .map((item) => item.identifier);
  const pageAllSelected =
    pageSelectableIds.length > 0 &&
    pageSelectableIds.every((identifier) => selectedIds.has(identifier));
  const pageSomeSelected = pageSelectableIds.some((identifier) => selectedIds.has(identifier));
  const toggleStorySelection = (identifier: string, checked: boolean) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      if (checked) next.add(identifier);
      else next.delete(identifier);
      return next;
    });
  };
  const togglePageSelection = (checked: boolean) => {
    setSelectedIds((previous) => {
      const next = new Set(previous);
      for (const identifier of pageSelectableIds) {
        if (checked) next.add(identifier);
        else next.delete(identifier);
      }
      return next;
    });
  };
  const clearBulkSelection = () => {
    setSelectedIds(new Set());
    setBulkPriority('');
    setBulkEpic('');
    setBulkNotice(null);
    setBulkErrors([]);
  };
  const applyBulkPriority = async () => {
    if (selectedIds.size === 0 || bulkPriority === '') return;
    const identifiers = [...selectedIds];
    const priority = Number(bulkPriority);
    const label =
      PRIORITY_OPTIONS.find((option) => option.value === bulkPriority)?.label ?? bulkPriority;
    setBulkBusy(true);
    setBulkNotice(null);
    setBulkErrors([]);
    setError(false);
    try {
      const result = await bulkUpdatePriority(identifiers, priority);
      const updatedIds = new Set(result.updated.map((item) => item.identifier));
      setSelectedIds((previous) => {
        const next = new Set(previous);
        for (const identifier of updatedIds) next.delete(identifier);
        return next;
      });
      setBulkNotice(
        `Updated ${result.updated.length} of ${identifiers.length} stories: priority set to ${label}.`
      );
      if (result.failed.length > 0) {
        setBulkErrors(
          result.failed.map(
            (item) => `${item.identifier}: ${item.error?.trim() || 'Update failed'}`
          )
        );
      }
      if (result.updated.length > 0) {
        setBulkPriority('');
        await refreshBacklog();
      }
    } catch (err) {
      setBulkErrors([err instanceof Error ? err.message : 'Bulk priority update failed.']);
    } finally {
      setBulkBusy(false);
    }
  };
  const applyBulkEpic = async () => {
    if (selectedIds.size === 0 || bulkEpic === '') return;
    const identifiers = [...selectedIds];
    const epic = epicOptions.find((item) => item.identifier === bulkEpic);
    const epicLabel = epic ? `${epic.identifier} — ${epic.title}` : bulkEpic;
    setBulkBusy(true);
    setBulkNotice(null);
    setBulkErrors([]);
    setError(false);
    try {
      const result = await bulkAssignEpic(identifiers, bulkEpic);
      const updatedIds = new Set(result.updated.map((item) => item.identifier));
      setSelectedIds((previous) => {
        const next = new Set(previous);
        for (const identifier of updatedIds) next.delete(identifier);
        return next;
      });
      setBulkNotice(
        `Updated ${result.updated.length} of ${identifiers.length} stories: assigned to ${epicLabel}.`
      );
      if (result.failed.length > 0) {
        setBulkErrors(
          result.failed.map(
            (item) => `${item.identifier}: ${item.error?.trim() || 'Assign epic failed'}`
          )
        );
      }
      if (result.updated.length > 0) {
        setBulkEpic('');
        await refreshBacklog();
      }
    } catch (err) {
      setBulkErrors([err instanceof Error ? err.message : 'Bulk epic assignment failed.']);
    } finally {
      setBulkBusy(false);
    }
  };
  const groupedStoryIds = new Set(
    mainStories.flatMap((group) => [
      group.identifier,
      ...group.children.map((child) => child.identifier),
    ])
  );
  const shouldFilterGroups = hasActiveFilters || backlogFilter === 'active';
  const visibleMainStories = shouldFilterGroups
    ? mainStories.filter((group) => {
        if (epicFilter !== 'all' && group.identifier !== epicFilter) return false;
        const parent = backlogById.get(group.identifier);
        return (
          (parent && matchesFilters(parent)) ||
          group.children.some((child) => matchesFilters({ ...child, parent: group.identifier }))
        );
      })
    : mainStories;
  const standaloneStories = filteredBacklog.filter(
    (item) => item.parent === null && !groupedStoryIds.has(item.identifier)
  );

  const renderExpandedStory = (item: BacklogItem) => {
    const done = DONE_STATES.has(item.state ?? '');
    const inReview = item.state === STORY_STATE.IN_REVIEW;
    const pickingUp = pickingUpId === item.identifier;
    const liveDescription =
      qaSnapshot?.identifier === item.identifier ? qaSnapshot.description : undefined;
    const description =
      inReview && liveDescription !== undefined
        ? liveDescription
        : item.description || liveDescription || null;
    const resolvedCriteria = resolveAcceptanceCriteria(description, specDraft.acceptance_criteria);
    const hasAcceptanceCriteria = Boolean(resolvedCriteria.criteria);
    const isDeletable = item.deletable === true;
    const retireExplanationId = `retire-help-${item.identifier}`;
    const retireSubject = item.state ? `${item.state} story` : 'This story';
    const retireExplanation = `${retireSubject} cannot be retired. Only ${STORY_STATE.BACKLOG}, ${STORY_STATE.TODO}, or ${STORY_STATE.READY} leaf stories with a parent can be retired.`;

    return (
      <div className="mt-3 space-y-3 border-t border-border pt-3">
        <div className="rounded-card border border-border bg-surface-muted/20 p-3 sm:p-4">
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted">
            Description
          </p>
          {description ? (
            <p className="whitespace-pre-wrap break-words text-sm leading-relaxed text-foreground">
              {description}
            </p>
          ) : (
            <p className="text-sm text-muted">No description.</p>
          )}
        </div>
        <StorySpecs
          identifier={item.identifier}
          values={specDraft}
          loading={loadingSpecs}
          readOnly={done || inReview}
          saving={savingSpecs}
          onChange={setSpecDraft}
          onSave={() => void onSaveSpecs(item.identifier)}
        />
        {!inReview && qaFeedback?.verdict === 'fail' && (
          <section
            aria-label="Quality Analyst findings"
            className="rounded-card border border-warning bg-surface-muted/20 p-3 sm:p-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Quality Analyst findings
              </h4>
              <Badge tone="danger">{`QA failed — returned to ${STORY_STATE.IN_PROGRESS}`}</Badge>
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm">
              {qaFeedback.findings || 'No findings provided.'}
            </p>
            {qaFeedback.evidence.length > 0 && (
              <ul className="mt-2 space-y-1 text-sm">
                {qaFeedback.evidence.map((link, index) => (
                  <li key={`${index}-${link}`}>
                    {/^https?:\/\//i.test(link) && URL.canParse(link) ? (
                      <a
                        href={link}
                        target="_blank"
                        rel="noreferrer"
                        className="break-all text-primary underline"
                      >
                        {link}
                      </a>
                    ) : (
                      <span className="break-words">{link}</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
        {inReview && (
          <section
            aria-label="Quality Analyst review"
            className="space-y-3 rounded-card border border-border bg-surface-muted/20 p-3 sm:p-4"
          >
            <div className="flex flex-wrap items-center gap-2">
              <h4 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Quality Analyst review
              </h4>
              <Badge tone="warning">{STORY_STATE.IN_REVIEW}</Badge>
            </div>
            {!loadingSpecs &&
              (!hasAcceptanceCriteria ? (
                <>
                  <ErrorNote>Acceptance criteria are required before QA sign-off.</ErrorNote>
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11! w-full sm:w-auto"
                    onClick={() => void onTransition(item.identifier, STORY_STATE.IN_PROGRESS)}
                    disabled={retiring === item.identifier}
                  >
                    {`Return to ${STORY_STATE.IN_PROGRESS} to add criteria`}
                  </Button>
                </>
              ) : (
                <>
                  <p className="break-words text-sm leading-relaxed text-muted">
                    Verify each acceptance criterion against the linked test evidence, then sign off
                    to {STORY_STATE.DONE} or send the story back to {STORY_STATE.IN_PROGRESS} with
                    findings.
                  </p>
                  {resolvedCriteria.source === 'legacy' && (
                    <div>
                      <h5 className="text-xs font-medium text-muted">
                        Acceptance criteria (from story description)
                      </h5>
                      <p className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed">
                        {resolvedCriteria.criteria}
                      </p>
                    </div>
                  )}
                  <label className="block min-w-0 text-xs font-medium text-muted">
                    QA findings (required when sending back)
                    <textarea
                      id={`qa-findings-${item.identifier}`}
                      value={qaFindings}
                      onChange={(event) => setQaFindings(event.target.value)}
                      rows={3}
                      placeholder="What failed, what is missing, and what to fix…"
                      className={REVIEW_TEXTAREA_CLASS}
                    />
                  </label>
                  <label className="block min-w-0 text-xs font-medium text-muted">
                    QA evidence links (required to sign off)
                    <textarea
                      id={`qa-evidence-${item.identifier}`}
                      value={qaEvidence}
                      onChange={(event) => {
                        setQaEvidence(event.target.value);
                        setQaEvidenceRequired(false);
                      }}
                      rows={3}
                      placeholder="Comma or newline-separated: test/coverage output, CI run URL, live tag read-back…"
                      className={REVIEW_TEXTAREA_CLASS}
                    />
                  </label>
                  {qaEvidenceError && (
                    <p role="alert" className="break-words text-sm leading-relaxed text-danger">
                      {qaEvidenceError}
                    </p>
                  )}
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      variant="primary"
                      size="sm"
                      className="min-h-11! w-full sm:w-auto"
                      onClick={() => void onQaReview(item.identifier, 'pass')}
                      disabled={
                        qaSubmitting ||
                        savingSpecs ||
                        qaSnapshot?.identifier !== item.identifier ||
                        qaSnapshot.token === null ||
                        qaEvidenceLinks.length === 0 ||
                        qaInvalidEvidence.length > 0
                      }
                    >
                      {qaSubmitting ? 'Reviewing…' : `Sign off & mark ${STORY_STATE.DONE}`}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="min-h-11! w-full sm:w-auto"
                      onClick={() => void onQaReview(item.identifier, 'fail')}
                      disabled={
                        qaSubmitting ||
                        savingSpecs ||
                        qaSnapshot?.identifier !== item.identifier ||
                        qaSnapshot.token === null ||
                        !qaFindings.trim()
                      }
                    >
                      {qaSubmitting ? 'Reviewing…' : `Send back to ${STORY_STATE.IN_PROGRESS}`}
                    </Button>
                  </div>
                  {qaFeedback?.verdict === 'fail' && (
                    <p className="break-words text-sm leading-relaxed text-muted">
                      Previous QA review failed: {qaFeedback.findings || 'No findings recorded.'}
                    </p>
                  )}
                </>
              ))}
          </section>
        )}
        <div className="space-y-3 rounded-card border border-border bg-surface p-3 sm:p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Story details &amp; actions
          </p>
          <div className="flex flex-wrap gap-2 wrap-anywhere text-xs text-muted">
            {item.parent && <MetaPill>Epic: {item.parent}</MetaPill>}
            <MetaPill>Created by: {item.created_by?.trim() || 'Unknown'}</MetaPill>
            {item.created_at && (
              <MetaPill>Created: {new Date(item.created_at).toLocaleString()}</MetaPill>
            )}
            {dates.get(item.identifier)?.started_at && (
              <MetaPill>
                Started: {new Date(dates.get(item.identifier)!.started_at!).toLocaleString()}
              </MetaPill>
            )}
            {dates.get(item.identifier)?.completed_at && (
              <MetaPill>
                Completed: {new Date(dates.get(item.identifier)!.completed_at!).toLocaleString()}
              </MetaPill>
            )}
            {item.url && (
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-primary/10 px-2 py-1 text-center font-medium text-primary hover:bg-primary/15"
              >
                Open story
              </a>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {!done && (
              <>
                <div className="flex w-full items-center gap-2 sm:w-auto">
                  <label
                    htmlFor={`priority-${item.identifier}`}
                    className="text-xs font-medium text-muted"
                  >
                    Priority
                  </label>
                  <Select
                    id={`priority-${item.identifier}`}
                    value={String(item.priority ?? 0)}
                    onChange={(value) => void onPriorityChange(item.identifier, Number(value))}
                    disabled={updatingPriority === item.identifier}
                    options={PRIORITY_OPTIONS}
                  />
                </div>
                {item.state !== STORY_STATE.IN_PROGRESS &&
                  item.state !== STORY_STATE.BLOCKED &&
                  !inReview && (
                    <Button
                      variant="primary"
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={() => void onPickStory(item.identifier)}
                      disabled={retiring === item.identifier}
                    >
                      {retiring === item.identifier ? 'Picking…' : 'Pick this now'}
                    </Button>
                  )}
                {item.state === STORY_STATE.BLOCKED && (
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() =>
                      void onTransition(
                        item.identifier,
                        preBlockState[item.identifier] ?? STORY_STATE.IN_PROGRESS
                      )
                    }
                    disabled={retiring === item.identifier}
                  >
                    {retiring === item.identifier ? '…' : 'Unblock'}
                  </Button>
                )}
                {(item.state === STORY_STATE.PENDING ||
                  (item.state === STORY_STATE.TODO && pickingUp)) && (
                  <Button
                    variant="outline"
                    size="md"
                    className="min-h-11! w-full sm:w-auto"
                    onClick={() => void onTransition(item.identifier, STORY_STATE.TODO)}
                    disabled={pickingUp || retiring === item.identifier}
                    aria-busy={pickingUp}
                  >
                    {pickingUp ? 'Picking up…' : 'Mark todo'}
                  </Button>
                )}
                {(item.state === STORY_STATE.BACKLOG ||
                  item.state === STORY_STATE.TODO ||
                  item.state === STORY_STATE.PENDING) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => void onTransition(item.identifier, STORY_STATE.READY)}
                    disabled={retiring === item.identifier}
                  >
                    {retiring === item.identifier ? '…' : 'Mark ready'}
                  </Button>
                )}
                {(item.state === STORY_STATE.BACKLOG || item.state === STORY_STATE.TODO) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => void onTransition(item.identifier, STORY_STATE.PENDING)}
                    disabled={retiring === item.identifier}
                  >
                    {retiring === item.identifier ? '…' : 'Mark pending'}
                  </Button>
                )}
                {(item.state === STORY_STATE.IN_PROGRESS || item.state === STORY_STATE.READY) && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="w-full sm:w-auto"
                    onClick={() => {
                      setPreBlockState((prev) => ({
                        ...prev,
                        [item.identifier]: item.state ?? STORY_STATE.IN_PROGRESS,
                      }));
                      void onTransition(item.identifier, STORY_STATE.BLOCKED);
                    }}
                    disabled={retiring === item.identifier}
                  >
                    {retiring === item.identifier ? '…' : 'Block'}
                  </Button>
                )}
                {item.state === STORY_STATE.IN_PROGRESS && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="min-h-11! w-full sm:w-auto"
                    onClick={() => void onSubmitForReview(item.identifier)}
                    disabled={
                      retiring === item.identifier ||
                      loadingSpecs ||
                      savingSpecs ||
                      !hasAcceptanceCriteria
                    }
                    title={
                      !hasAcceptanceCriteria
                        ? 'Acceptance criteria required before review'
                        : undefined
                    }
                  >
                    {retiring === item.identifier ? 'Submitting…' : 'Submit for review'}
                  </Button>
                )}
              </>
            )}
            <div className="flex w-full min-w-0 flex-col gap-1 sm:ml-auto sm:w-auto sm:items-end">
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-danger sm:w-auto"
                onClick={() => void onDeleteStory(item.identifier)}
                disabled={retiring === item.identifier || !isDeletable}
                aria-describedby={!isDeletable ? retireExplanationId : undefined}
                title={!isDeletable ? retireExplanation : undefined}
              >
                {retiring === item.identifier ? 'Deleting…' : 'Delete'}
              </Button>
              {!isDeletable && (
                <p
                  id={retireExplanationId}
                  className="min-w-0 w-full break-words text-sm leading-relaxed text-muted sm:max-w-xs sm:text-right"
                >
                  {retireExplanation}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderGroupedStory = (story: MainStoryChild, item?: BacklogItem) => {
    const expanded = expandedId === story.identifier;
    const done = DONE_STATES.has(story.state ?? '');
    const row = (
      <StoryRow
        identifier={story.identifier}
        title={story.title}
        description={item?.description}
        state={story.state}
        ageDays={item ? daysInState(item, ageNow) : null}
        priority={story.priority}
        labels={item?.labels}
        createdAt={item?.created_at}
        createdBy={item?.created_by?.trim() || 'Unknown'}
        startedAt={item?.started_at}
        completedAt={item?.completed_at}
        groomingStartedAt={item?.grooming_started_at}
        groomingCompletedAt={item?.grooming_completed_at}
        category={featureFor(story.identifier)}
        agent={item?.finished_by_agent ?? item?.picked_by_agent}
      />
    );

    return (
      <li
        key={story.identifier}
        className={`min-w-0 rounded border border-border bg-surface-muted px-3 py-2 ${
          done ? 'border-dashed' : ''
        }`}
      >
        {item ? (
          <>
            <button
              type="button"
              onClick={() => setExpandedId(expanded ? null : story.identifier)}
              className="flex w-full min-w-0 flex-col gap-1 text-left"
            >
              {row}
              <span className="min-w-0 break-words text-xs text-muted">
                Assignee: {item.assignee ?? 'Unassigned'}
              </span>
            </button>
            <DependencyBadges
              item={item}
              blockedBy={dependencyMaps.blockedBy}
              blocks={dependencyMaps.blocks}
              storyById={backlogById}
              showStatus={dependenciesLoaded !== false}
            />
            <GapFlags item={item} />
            {expanded && renderExpandedStory(item)}
          </>
        ) : (
          row
        )}
      </li>
    );
  };

  return (
    <div className="mx-auto w-full">
      <StoriesNav />
      <PageHeader
        title={STORY_STATE.BACKLOG}
        description="Review, prioritize, enhance, and manage product-owner stories."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <label className="flex items-center gap-1.5 text-xs font-medium text-muted">
              <span className="hidden sm:inline">Epic</span>
              <Select
                aria-label="Filter by epic"
                value={epicFilter}
                options={epicFilterOptions}
                onChange={(value) => {
                  setEpicFilter(value);
                  setPage(0);
                }}
                className="w-full sm:w-auto"
                contentClassName="w-64 min-w-64 max-w-[calc(100vw-2rem)]"
                viewportClassName="w-full"
              />
            </label>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void refreshBacklog();
                void loadSuggestNext();
              }}
              disabled={loadingBacklog || pickup.refreshing}
              aria-busy={pickup.refreshing}
            >
              <RefreshCw aria-hidden className="h-3.5 w-3.5" />
              Refresh
            </Button>
          </div>
        }
      />

      <div className="mt-6">
        <Button
          variant={intakeOpen ? 'ghost' : 'primary'}
          size="sm"
          className="w-full sm:w-auto"
          onClick={() => setIntakeOpen((open) => !open)}
        >
          <Plus aria-hidden className="h-3.5 w-3.5" />
          {intakeOpen ? 'Cancel' : 'New story'}
        </Button>

        {intakeOpen && (
          <Card className="mt-3">
            <h3 className="break-words wrap-anywhere text-sm font-semibold">Intake a new story</h3>
            <p className="mt-1 text-xs text-muted">
              Capture a story directly with acceptance criteria, priority, epic, and status.
            </p>
            <div className="mt-4 flex flex-col gap-3">
              <ClearableInput
                value={intakeTitle}
                onChange={setIntakeTitle}
                placeholder="Story title"
                aria-label="Story title"
                className="px-3 py-2"
              />
              <textarea
                value={intakeDescription}
                onChange={(event) => setIntakeDescription(event.target.value)}
                placeholder="Description (optional)"
                aria-label="Description (optional)"
                rows={3}
                className="w-full rounded border border-border bg-surface px-3 py-2 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
              <label
                htmlFor="intake-acceptance-criteria"
                className="block min-w-0 text-xs font-medium text-muted"
              >
                Acceptance criteria (required)
                <textarea
                  id="intake-acceptance-criteria"
                  required
                  value={intakeAcceptanceCriteria}
                  onChange={(event) => setIntakeAcceptanceCriteria(event.target.value)}
                  placeholder="List checkable criteria, e.g. Given/When/Then…"
                  rows={3}
                  className={REVIEW_TEXTAREA_CLASS}
                />
              </label>
              {checkingDuplicates && (
                <p className="text-xs text-muted" aria-live="polite">
                  Checking for duplicates…
                </p>
              )}
              {!checkingDuplicates && duplicateSuggestions.length > 0 && (
                <div
                  role="status"
                  aria-live="polite"
                  className="rounded border border-warning bg-surface-muted p-3"
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <p className="min-w-0 break-words wrap-anywhere text-sm font-medium text-foreground">
                      Possible duplicates ({duplicateSuggestions.length})
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="w-full sm:w-auto"
                      onClick={() => setDuplicateSuggestions([])}
                    >
                      Dismiss
                    </Button>
                  </div>
                  <ul className="mt-2 space-y-2">
                    {duplicateSuggestions.map((dup) => (
                      <li
                        key={dup.identifier}
                        className="rounded border border-border bg-surface p-3"
                      >
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0 break-words wrap-anywhere">
                            <a
                              href={dup.url ?? undefined}
                              target="_blank"
                              rel="noreferrer"
                              className="text-sm font-medium text-primary underline-offset-2 hover:underline"
                            >
                              {dup.identifier}
                            </a>{' '}
                            <span className="text-sm text-foreground">{dup.title}</span>
                          </div>
                          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                            {dup.state && <Badge tone="neutral">{dup.state}</Badge>}
                            <Badge tone="warning">{Math.round(dup.score * 100)}% match</Badge>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs text-muted">
                    Suggestions only — authoring is not blocked. Link to an existing story instead
                    of creating a duplicate.
                  </p>
                </div>
              )}
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <label className="flex flex-col gap-1 text-xs font-medium text-muted">
                  Priority
                  <Select
                    value={String(intakePriority)}
                    onChange={(value) => setIntakePriority(Number(value))}
                    options={PRIORITY_OPTIONS}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium text-muted">
                  Epic
                  <Select
                    value={intakeEpic}
                    onChange={setIntakeEpic}
                    options={[
                      { value: '', label: 'No epic' },
                      ...epicOptions.map((epic) => ({
                        value: epic.identifier,
                        label: `${epic.identifier} — ${epic.title}`,
                      })),
                    ]}
                  />
                </label>
                <div className="flex flex-col gap-1 text-xs font-medium text-muted">
                  Profile
                  <Select
                    aria-label="Profile"
                    value={intakeProfile}
                    onChange={setIntakeProfile}
                    options={intakeProfileOptions}
                  />
                </div>
                <label className="flex flex-col gap-1 text-xs font-medium text-muted">
                  Status
                  <Select
                    value={intakeState}
                    onChange={(value) => {
                      const state = INTAKE_STATES.find((candidate) => candidate === value);
                      if (state !== undefined) setIntakeState(state);
                      else console.warn('Invalid intake status:', value);
                    }}
                    options={INTAKE_STATES}
                  />
                </label>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="primary"
                  size="sm"
                  className="min-h-11! w-full sm:w-auto"
                  onClick={() => void onSubmitIntake()}
                  disabled={
                    submittingIntake || !intakeTitle.trim() || !intakeAcceptanceCriteria.trim()
                  }
                >
                  {submittingIntake ? 'Adding…' : 'Add story'}
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>

      {(error || mainStoriesError) && (
        <ErrorNote onRetry={() => void refreshBacklog()}>
          Could not reach the product-owner backend.
        </ErrorNote>
      )}

      {pickUpError && (
        <div className="mb-4 flex min-w-0 flex-col gap-2">
          <ErrorNote>{pickUpError}</ErrorNote>
          <Button
            variant="outline"
            size="sm"
            className="min-h-11! w-full sm:w-auto self-start"
            onClick={() => setPickUpError(null)}
          >
            Dismiss
          </Button>
        </div>
      )}
      {pickUpNotice && (
        <p role="status" className="mb-4 min-w-0 break-words text-sm text-muted">
          {pickUpNotice}
        </p>
      )}

      <section className="mt-6">
        <h3 className="mb-2 flex min-w-0 items-center gap-2 break-words wrap-anywhere text-sm font-semibold text-muted">
          <ClipboardList aria-hidden className="h-4 w-4 shrink-0" />
          {STORY_STATE.BACKLOG}
        </h3>
        <div className="mb-3 flex flex-col gap-2 rounded-card border border-border bg-surface p-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p className="min-w-0 break-words wrap-anywhere text-sm font-semibold text-foreground">
            View
          </p>
          <Tabs
            aria-label={`${STORY_STATE.BACKLOG} view`}
            options={VIEW_OPTIONS}
            value={view}
            onValueChange={(value) => {
              setView(value);
              setPage(0);
            }}
            gridMobile
            className="w-full sm:w-fit"
          />
        </div>
        {backlogFilter === 'active' && !suggestNextFocusMapped && (
          <div
            role="alert"
            className="mb-3 flex flex-col gap-2 rounded-card border border-warning bg-surface p-3"
          >
            <Badge tone="warning" size="md" className="self-start">
              Focus not mapped
            </Badge>
            <p className="break-words wrap-anywhere text-sm text-muted">
              The active focus didn&apos;t map to a canonical feature — set a feature on the active
              focus so the pickup order is reliable.
            </p>
          </div>
        )}
        {backlogFilter === 'active' && totalAvailable > 0 && (
          <div className="mb-3 flex flex-col gap-2 rounded-card border border-border bg-surface p-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="min-w-0 break-words wrap-anywhere text-sm text-muted">
              Showing top {Math.min(TOP_N, totalAvailable)} of {totalAvailable} prioritised stories.
            </p>
            {pickupTruncated && (
              <>
                <Badge tone="warning" size="md" className="self-start">
                  Truncated
                </Badge>
                <span className="break-words text-xs text-muted">
                  The pickup snapshot ranks {pickupSnapshotCount} stories; the remaining{' '}
                  {totalAvailable - pickupSnapshotCount} follow in priority order.
                </span>
              </>
            )}
          </div>
        )}

        <div className="mb-3 rounded-card border border-border bg-surface p-3">
          <details ref={detailsRef} className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
              <span className="font-semibold text-foreground">Filters</span>
              <span className="min-w-0 flex-1 text-xs text-muted">
                Status: {STATUS_FILTERS.find((option) => option.value === backlogFilter)?.label}
                {' · '}Priority:{' '}
                {PRIORITY_FILTERS.find((option) => option.value === priorityFilter)?.label}
                {' · '}Epic:{' '}
                {epicFilterOptions.find((option) => option.value === epicFilter)?.label}
                {' · '}Needs triage: {triageFilterLabel}
              </span>
              <span aria-live="polite" aria-atomic="true" className="shrink-0 text-xs text-muted">
                {filteredBacklog.length} of {backlog.length}
                <span className="sr-only"> tickets match</span>
              </span>
              <ChevronDown
                aria-hidden
                className="h-4 w-4 shrink-0 text-muted transition-transform group-open:rotate-180"
              />
            </summary>
            <div className="mt-3 grid gap-3 lg:grid-cols-4 xl:grid-cols-5">
              <div className="min-w-0">
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                    Status
                  </legend>
                  <Select
                    aria-label={`${STORY_STATE.BACKLOG} status`}
                    value={backlogFilter}
                    options={STATUS_FILTERS.map((option) => ({
                      value: option.value,
                      label: option.label,
                    }))}
                    onChange={(value) => {
                      setBacklogFilter(value as BacklogFilter);
                      setPage(0);
                      if (value === 'active') void loadSuggestNext();
                    }}
                    className="w-full sm:w-auto"
                  />
                </fieldset>
              </div>
              <div className="min-w-0">
                <fieldset className="min-w-0">
                  <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                    Priority
                  </legend>
                  <Select
                    aria-label={`${STORY_STATE.BACKLOG} priority`}
                    value={String(priorityFilter)}
                    options={PRIORITY_FILTERS.map((option) => ({
                      value: String(option.value),
                      label: option.label,
                    }))}
                    onChange={(value) => {
                      setPriorityFilter(value === 'all' ? 'all' : Number(value));
                      setPage(0);
                    }}
                    className="w-full sm:w-auto"
                  />
                </fieldset>
              </div>
              <fieldset className="min-w-0">
                <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                  Epic
                </legend>
                <Select
                  aria-label={`${STORY_STATE.BACKLOG} epic`}
                  value={epicFilter}
                  options={epicFilterOptions}
                  onChange={(value) => {
                    setEpicFilter(value);
                    setPage(0);
                  }}
                  className="w-full sm:w-auto"
                />
              </fieldset>
              <fieldset className="min-w-0">
                <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
                  Needs triage
                </legend>
                <Select
                  aria-label="Needs triage"
                  value={triageFilter}
                  options={TRIAGE_FILTERS}
                  onChange={(value) => {
                    setTriageFilter(value);
                    setPage(0);
                  }}
                  className="w-full sm:w-auto"
                />
              </fieldset>
            </div>
          </details>
          <div className="mt-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">
              Search tickets
            </p>
            <div className="relative">
              <Search
                aria-hidden
                className="pointer-events-none absolute left-3 top-1/2 z-10 h-4 w-4 -translate-y-1/2 text-muted"
              />
              <ClearableInput
                value={ticketSearch}
                onChange={(value) => {
                  setTicketSearch(value);
                  setPage(0);
                }}
                aria-label="Search tickets"
                placeholder="e.g. COM-855 or 855"
                className="py-2 pl-9"
              />
            </div>
            <p className="mt-1 text-xs text-muted">
              Searches loaded stories within the selected status and priority.
            </p>
          </div>
        </div>

        {view !== 'grouped' && view !== 'epics' && filteredBacklog.length > 0 && (
          <div className="sticky bottom-0 z-10 mb-3 flex flex-col gap-2 rounded-card border-t border-border bg-white/95 px-3 py-2 pb-[env(safe-area-inset-bottom)] text-xs text-muted backdrop-blur sm:flex-row sm:items-center sm:justify-between">
            <span className="text-center font-medium sm:text-left">
              Showing {pageStart + 1}-{Math.min(pageStart + PAGE_SIZE, filteredBacklog.length)} of{' '}
              {filteredBacklog.length}
            </span>
            {pageCount > 1 && (
              <div className="flex items-center justify-center gap-2 sm:justify-end">
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="inline-flex shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-w-11 min-h-11 w-auto!"
                        aria-label="Previous page"
                        disabled={currentPage === 0}
                        onClick={() => goToPage(Math.max(0, currentPage - 1))}
                      >
                        <ChevronLeft aria-hidden className="h-4 w-4" />
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>Previous page</TooltipContent>
                </Tooltip>
                <span className="text-center text-sm">
                  {currentPage + 1} / {pageCount}
                </span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="inline-flex shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        className="min-w-11 min-h-11 w-auto!"
                        aria-label="Next page"
                        disabled={currentPage >= pageCount - 1}
                        onClick={() => goToPage(Math.min(pageCount - 1, currentPage + 1))}
                      >
                        <ChevronRight aria-hidden className="h-4 w-4" />
                      </Button>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>Next page</TooltipContent>
                </Tooltip>
              </div>
            )}
          </div>
        )}

        {loadingBacklog ? (
          <Skeleton rows={6} />
        ) : view === 'readiness' ? (
          <BacklogReadinessView
            items={backlog}
            onMove={(identifier, state) => void onTransition(identifier, state)}
            moving={retiring !== null}
          />
        ) : view === 'epics' ? (
          <EpicRollupView
            groups={
              epicFilter === 'all'
                ? epicRollupGroups
                : epicRollupGroups.filter((group) => group.identifier === epicFilter)
            }
          />
        ) : view !== 'grouped' && search && filteredBacklog.length === 0 ? (
          emptyState
        ) : view === 'board' ? (
          <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
            {(
              [
                {
                  name: STORY_STATE.BACKLOG,
                  tone: STATE_TONE[STORY_STATE.BACKLOG],
                  matches: (item: BacklogItem) => item.state === STORY_STATE.BACKLOG,
                },
                {
                  name: STORY_STATE.PENDING,
                  tone: STATE_TONE[STORY_STATE.PENDING],
                  matches: (item: BacklogItem) => item.state === STORY_STATE.PENDING,
                },
                {
                  name: STORY_STATE.TODO,
                  tone: STATE_TONE[STORY_STATE.TODO],
                  matches: (item: BacklogItem) => item.state === STORY_STATE.TODO,
                },
                {
                  name: STORY_STATE.GROOMING,
                  tone: STATE_TONE[STORY_STATE.GROOMING],
                  matches: (item: BacklogItem) => item.state === STORY_STATE.GROOMING,
                },
                {
                  name: `${STORY_STATE.READY} (marked manually)`,
                  tone: STATE_TONE[STORY_STATE.READY],
                  matches: (item: BacklogItem) => item.state === STORY_STATE.READY,
                },
                {
                  name: STORY_STATE.IN_PROGRESS,
                  tone: STATE_TONE[STORY_STATE.IN_PROGRESS],
                  matches: (item: BacklogItem) => item.state === STORY_STATE.IN_PROGRESS,
                },
                {
                  name: STORY_STATE.IN_REVIEW,
                  tone: STATE_TONE[STORY_STATE.IN_REVIEW],
                  matches: (item: BacklogItem) => item.state === STORY_STATE.IN_REVIEW,
                },
                {
                  name: STORY_STATE.BLOCKED,
                  tone: STATE_TONE[STORY_STATE.BLOCKED],
                  matches: (item: BacklogItem) => item.state === STORY_STATE.BLOCKED,
                },
                {
                  name: STORY_STATE.DONE,
                  tone: STATE_TONE[STORY_STATE.DONE],
                  matches: (item: BacklogItem) => DONE_STATES.has(item.state ?? ''),
                },
              ] satisfies { name: string; tone: Tone; matches: (item: BacklogItem) => boolean }[]
            ).map((column) => {
              const stories = paginatedBacklog.filter(column.matches);
              return (
                <section
                  key={column.name}
                  className="rounded-card border border-border bg-surface p-3"
                >
                  <h4 className="mb-3 break-words wrap-anywhere text-sm font-semibold text-foreground">
                    <Badge tone={column.tone}>{column.name}</Badge>{' '}
                    <span className="text-muted">({stories.length})</span>
                  </h4>
                  {stories.length === 0 ? (
                    <p className="py-2 text-sm text-muted">Empty</p>
                  ) : (
                    <ul className="space-y-1">
                      {stories.map((item) => {
                        const expanded = expandedId === item.identifier;
                        return (
                          <li
                            key={item.identifier}
                            className="rounded border border-border bg-surface-muted px-3 py-2"
                          >
                            <button
                              type="button"
                              onClick={() => setExpandedId(expanded ? null : item.identifier)}
                              className="flex w-full flex-col gap-2 text-left"
                            >
                              <StoryRow
                                identifier={item.identifier}
                                title={item.title}
                                description={item.description}
                                state={item.state}
                                ageDays={daysInState(item, ageNow)}
                                priority={item.priority}
                                labels={item.labels}
                                createdAt={item.created_at}
                                createdBy={item.created_by?.trim() || 'Unknown'}
                                startedAt={item.started_at}
                                completedAt={item.completed_at}
                                groomingStartedAt={item.grooming_started_at}
                                groomingCompletedAt={item.grooming_completed_at}
                                category={featureFor(item.identifier)}
                                agent={item.finished_by_agent ?? item.picked_by_agent}
                              />
                            </button>
                            <DependencyBadges
                              item={item}
                              blockedBy={dependencyMaps.blockedBy}
                              blocks={dependencyMaps.blocks}
                              storyById={backlogById}
                              showStatus={dependenciesLoaded !== false}
                            />
                            {expanded && renderExpandedStory(item)}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        ) : view === 'grouped' ? (
          visibleMainStories.length === 0 && standaloneStories.length === 0 ? (
            emptyState
          ) : (
            <>
              <p className="text-sm text-muted">
                {
                  backlog.filter(
                    ({ state, parent, priority, description }) =>
                      !DONE_STATES.has(state ?? '') &&
                      needsAttention(storyGaps({ parent, priority, description }))
                  ).length
                }{' '}
                of {backlog.filter((item) => !DONE_STATES.has(item.state ?? '')).length} active
                stories need attention (missing epic, priority or acceptance criteria)
              </p>
              <div className="space-y-4">
                {visibleMainStories.map((group) => (
                  <section
                    key={group.identifier}
                    className="rounded-card border border-border bg-surface p-3"
                  >
                    <header className="mb-3 flex flex-col gap-2">
                      <h4 className="break-words wrap-anywhere text-sm text-foreground">
                        <strong>{group.identifier}</strong> {group.title}
                      </h4>
                      <div className="flex flex-wrap gap-1">
                        {group.started && <Badge tone="info">Started</Badge>}
                        <Badge tone="primary">
                          {group.done_children}/{group.total_children} done
                        </Badge>
                        {group.total_children > 0 &&
                          group.done_children === group.total_children && (
                            <Badge tone="success">Complete</Badge>
                          )}
                        {!group.started && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full sm:w-auto"
                            onClick={() => void onPickMainStory(group.identifier)}
                            disabled={retiring === group.identifier}
                          >
                            {retiring === group.identifier ? 'Picking…' : 'Pick main story'}
                          </Button>
                        )}
                      </div>
                    </header>
                    <ul className="space-y-1 pl-3">
                      {group.children.map((child) =>
                        renderGroupedStory(child, backlogById.get(child.identifier))
                      )}
                    </ul>
                  </section>
                ))}
                {standaloneStories.length > 0 && (
                  <section className="rounded-card border border-border bg-surface p-3">
                    <h4 className="mb-3 break-words wrap-anywhere text-sm font-semibold text-foreground">
                      Standalone
                    </h4>
                    <ul className="space-y-1">
                      {standaloneStories.map((item) => renderGroupedStory(item, item))}
                    </ul>
                  </section>
                )}
              </div>
            </>
          )
        ) : filteredBacklog.length === 0 ? (
          emptyState
        ) : (
          <>
            <div className="mb-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="flex min-h-11 items-center gap-2 text-sm text-foreground">
                  <input
                    type="checkbox"
                    className="h-4 w-4"
                    checked={pageAllSelected}
                    ref={(element) => {
                      if (element) element.indeterminate = pageSomeSelected && !pageAllSelected;
                    }}
                    onChange={(event) => togglePageSelection(event.target.checked)}
                    disabled={pageSelectableIds.length === 0 || bulkBusy}
                    aria-label="Select all stories on this page"
                  />
                  Select all on this page
                </label>
                {selectedIds.size > 0 && (
                  <span role="status" className="text-sm font-medium text-muted">
                    {selectedIds.size} selected
                  </span>
                )}
              </div>
              {selectedIds.size > 0 && (
                <Card as="section" aria-label="Bulk story actions" className="space-y-3">
                  <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                    <div className="min-w-0 flex-1 sm:max-w-56">
                      <Select
                        aria-label="Bulk priority"
                        value={bulkPriority}
                        onChange={setBulkPriority}
                        options={PRIORITY_OPTIONS.map(({ value, label }) => ({
                          value,
                          label,
                        }))}
                        placeholder="Set priority"
                        disabled={bulkBusy}
                        className="w-full"
                      />
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void applyBulkPriority()}
                      disabled={bulkBusy || bulkPriority === '' || selectedIds.size === 0}
                    >
                      Apply priority
                    </Button>
                    <div className="min-w-0 flex-1 sm:max-w-72">
                      <Select
                        aria-label="Bulk epic"
                        value={bulkEpic}
                        onChange={setBulkEpic}
                        options={epicOptions.map((epic) => ({
                          value: epic.identifier,
                          label: `${epic.identifier} — ${epic.title}`,
                        }))}
                        placeholder="Assign epic"
                        disabled={bulkBusy || epicOptions.length === 0}
                        className="w-full"
                      />
                    </div>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => void applyBulkEpic()}
                      disabled={bulkBusy || bulkEpic === '' || selectedIds.size === 0}
                    >
                      Assign epic
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={clearBulkSelection}
                      disabled={bulkBusy}
                    >
                      Clear selection
                    </Button>
                  </div>
                </Card>
              )}
              {bulkNotice && (
                <p role="status" className="break-words text-sm text-foreground">
                  {bulkNotice}
                </p>
              )}
              {bulkErrors.length > 0 && (
                <ErrorNote>
                  <ul className="list-disc space-y-1 pl-4">
                    {bulkErrors.map((message) => (
                      <li key={message}>{message}</li>
                    ))}
                  </ul>
                </ErrorNote>
              )}
            </div>

            {/* Pending in focus area section */}
            {focusLoading ? (
              <Card className="mb-4">
                <Skeleton rows={4} label="Loading pending stories" />
              </Card>
            ) : focusArea ? (
              <Card className="mb-4" as="section" aria-label="Pending in focus area">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-sm font-semibold text-foreground">
                    Pending in focus area
                  </h2>
                  <Badge tone="info">{pendingInFocus.length} pending</Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Stories in the active focus track ({focusArea}) that are not yet pickable.
                </p>
                {pendingInFocus.length === 0 ? (
                  <EmptyNote>
                    No stories in the active focus track yet — stories appear here once assigned to
                    the focus area; set a focus track in Scope Allocation to surface them.
                  </EmptyNote>
                ) : (
                  <ul className="mt-3 space-y-1">
                    {pendingInFocus.map((item) => {
                      const reason = derivePendingReason({
                        state: item.state,
                        description: item.description,
                        acceptance_criteria: null, // Will be loaded from specs if needed
                        blocked_by: [], // Will be loaded from dependencies if needed
                        assignee: item.assignee,
                      });
                      return (
                        <li
                          key={item.identifier}
                          className="min-w-0 rounded border border-border bg-surface-muted px-3 py-2"
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedId(item.identifier)}
                            className="flex w-full min-w-0 flex-col gap-1 text-left"
                          >
                            <StoryRow
                              identifier={item.identifier}
                              title={item.title}
                              description={item.description}
                              state={item.state}
                              ageDays={daysInState(item, ageNow)}
                              priority={item.priority}
                              labels={item.labels}
                              createdAt={item.created_at}
                              createdBy={item.created_by?.trim() || 'Unknown'}
                              startedAt={item.started_at}
                              completedAt={item.completed_at}
                              groomingStartedAt={item.grooming_started_at}
                              groomingCompletedAt={item.grooming_completed_at}
                              category={featureFor(item.identifier)}
                              agent={item.finished_by_agent ?? item.picked_by_agent}
                            />
                            {reason && (
                              <span className="min-w-0 break-words text-sm text-muted">
                                {reason}
                              </span>
                            )}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </Card>
            ) : null}

            {/* UI/UX Improvements section */}
            {improvementsLoading ? (
              <Card className="mb-4">
                <Skeleton rows={3} label="Loading UI/UX improvements" />
              </Card>
            ) : uiUxImprovements.length > 0 ? (
              <Card className="mb-4" as="section" aria-label="UI/UX improvements">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-sm font-semibold text-foreground">UI/UX Improvements</h2>
                  <Badge tone="info">{uiUxImprovements.length} proposed</Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Proposed improvements to enhance user experience and interface design.
                </p>
                <ul className="mt-3 space-y-1">
                  {uiUxImprovements.slice(0, 5).map((imp) => (
                    <li
                      key={imp.improvement_id}
                      className="min-w-0 rounded border border-border bg-surface-muted px-3 py-2"
                    >
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="min-w-0 break-words text-sm font-medium text-foreground">
                          {imp.title}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <Badge tone={imp.status === 'approved' ? 'success' : 'warning'}>
                            {imp.status}
                          </Badge>
                          <Badge tone="neutral">{imp.priority}</Badge>
                          <Badge tone="neutral">{imp.category}</Badge>
                        </div>
                        <span className="min-w-0 break-words text-xs text-muted">
                          {imp.description.slice(0, 150)}
                          {imp.description.length > 150 ? '...' : ''}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}

            {/* Code Improvements section */}
            {improvementsLoading ? (
              <Card className="mb-4">
                <Skeleton rows={3} label="Loading code improvements" />
              </Card>
            ) : codeImprovements.length > 0 ? (
              <Card className="mb-4" as="section" aria-label="Code improvements">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="text-sm font-semibold text-foreground">Code Improvements</h2>
                  <Badge tone="info">{codeImprovements.length} proposed</Badge>
                </div>
                <p className="mt-1 text-xs text-muted">
                  Proposed improvements to code quality, performance, and maintainability.
                </p>
                <ul className="mt-3 space-y-1">
                  {codeImprovements.slice(0, 5).map((imp) => (
                    <li
                      key={imp.improvement_id}
                      className="min-w-0 rounded border border-border bg-surface-muted px-3 py-2"
                    >
                      <div className="flex min-w-0 flex-col gap-1">
                        <span className="min-w-0 break-words text-sm font-medium text-foreground">
                          {imp.title}
                        </span>
                        <div className="flex flex-wrap gap-2">
                          <Badge tone={imp.status === 'approved' ? 'success' : 'warning'}>
                            {imp.status}
                          </Badge>
                          <Badge tone="neutral">{imp.priority}</Badge>
                          <Badge tone="neutral">{imp.category}</Badge>
                        </div>
                        <span className="min-w-0 break-words text-xs text-muted">
                          {imp.description.slice(0, 150)}
                          {imp.description.length > 150 ? '...' : ''}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            ) : null}

            <Card
              tabIndex={0}
              role="region"
              aria-label="Ranked backlog stories"
              className="max-h-[60vh] overflow-y-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            >
              <ul className="space-y-1">
                {paginatedBacklog.map((item, index) => {
                  const expanded = expandedId === item.identifier;
                  const done = DONE_STATES.has(item.state ?? '');
                  const activeRank = backlogFilter === 'active' ? pageStart + index + 1 : null;

                  return (
                    <li
                      key={item.identifier}
                      data-story-id={item.identifier}
                      className={`min-h-11 rounded border border-border bg-surface px-3 py-2 ${
                        draggingId === item.identifier ? 'opacity-50' : ''
                      } ${overId === item.identifier ? 'ring-2 ring-primary' : ''}`}
                    >
                      <div className="flex min-w-0 break-words items-start gap-1">
                        <label className="flex min-h-11 min-w-0 shrink-0 cursor-pointer items-center justify-center break-words">
                          <input
                            type="checkbox"
                            className="h-4 w-4"
                            checked={selectedIds.has(item.identifier)}
                            onChange={(event) =>
                              toggleStorySelection(item.identifier, event.target.checked)
                            }
                            disabled={done || bulkBusy}
                            aria-label={`Select ${item.identifier}`}
                          />
                        </label>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <button
                              type="button"
                              aria-label={`Reorder ${item.title}`}
                              disabled={done}
                              className={
                                'touch-none mr-1 flex h-11 w-11 min-w-0 break-words shrink-0 ' +
                                'cursor-grab items-center justify-center rounded border border-border ' +
                                'bg-surface-muted text-muted focus-visible:outline focus-visible:outline-2 ' +
                                'focus-visible:outline-offset-2 focus-visible:outline-primary active:cursor-grabbing'
                              }
                              onPointerDown={(event) =>
                                onReorderPointerDown(event, item.identifier)
                              }
                              onPointerMove={(event) =>
                                onReorderPointerMove(event, item.identifier)
                              }
                              onPointerUp={() => void onReorderPointerUp(item.identifier)}
                              onPointerCancel={onReorderPointerCancel}
                              onKeyDown={(event) => void onReorderKeyDown(event, item.identifier)}
                            >
                              <span aria-hidden="true">⠿</span>
                            </button>
                          </TooltipTrigger>
                          <TooltipContent>Drag to reorder</TooltipContent>
                        </Tooltip>
                        <button
                          type="button"
                          onClick={() => setExpandedId(expanded ? null : item.identifier)}
                          className="flex min-h-11 w-full min-w-0 flex-col gap-2 break-words rounded text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:flex-row sm:items-center sm:justify-between"
                        >
                          <StoryRow
                            identifier={item.identifier}
                            title={item.title}
                            description={item.description}
                            state={item.state}
                            ageDays={daysInState(item, ageNow)}
                            priority={item.priority}
                            labels={item.labels}
                            createdAt={item.created_at}
                            createdBy={item.created_by?.trim() || 'Unknown'}
                            startedAt={item.started_at}
                            completedAt={item.completed_at}
                            groomingStartedAt={item.grooming_started_at}
                            groomingCompletedAt={item.grooming_completed_at}
                            category={featureFor(item.identifier)}
                            agent={item.finished_by_agent ?? item.picked_by_agent}
                            left={
                              activeRank === null || activeRank > TOP_N ? undefined : (
                                <Badge tone={activeRank === 1 ? 'primary' : 'neutral'}>
                                  #{activeRank}
                                  {activeRank === 1 ? ' next' : ''}
                                </Badge>
                              )
                            }
                          />
                        </button>
                      </div>
                      {activeRank !== null && (
                        <div className="mt-2 flex justify-end">
                          <Button
                            variant="primary"
                            size="sm"
                            className="w-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:w-auto"
                            onClick={() => void onPickStory(item.identifier)}
                            disabled={retiring === item.identifier}
                          >
                            {retiring === item.identifier ? 'Picking…' : 'Pick this'}
                          </Button>
                        </div>
                      )}
                      {activeRank !== null && suggestFactorsById.get(item.identifier) != null && (
                        <WhyNextFactors
                          rank={activeRank}
                          factors={suggestFactorsById.get(item.identifier) as RankingFactors}
                        />
                      )}
                      <DependencyBadges
                        item={item}
                        blockedBy={dependencyMaps.blockedBy}
                        blocks={dependencyMaps.blocks}
                        storyById={backlogById}
                        showStatus={dependenciesLoaded !== false}
                      />
                      <GapFlags item={item} />
                      {expanded && renderExpandedStory(item)}
                    </li>
                  );
                })}
              </ul>
            </Card>
          </>
        )}
      </section>
    </div>
  );
}
