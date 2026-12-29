import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpDown, CheckSquare, Square } from 'lucide-react';
import {
  AdminPageShell,
  Badge,
  Button,
  Card,
  ClearableInput,
  EmptyNote,
  ErrorNote,
  LiveRegion,
  Select,
  Skeleton,
} from '../components/ui';
import {
  getImprovements,
  type ConversionResponse,
  type Improvement,
  type ImprovementFilters,
  type Priority,
  type Scope,
  type Status,
} from '../lib/improvements';
import ImprovementProposalDialog from '../components/ImprovementProposalDialog';
import ImprovementConversionDialog from '../components/ImprovementConversionDialog';

const STATUS_OPTIONS: { value: Status | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'proposed', label: 'Proposed' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'delayed', label: 'Delayed' },
  { value: 'converted', label: 'Converted' },
];

const PRIORITY_OPTIONS: { value: Priority | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'high', label: 'High' },
  { value: 'medium', label: 'Medium' },
  { value: 'low', label: 'Low' },
];

const SCOPE_OPTIONS: { value: Scope | 'all'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'admin', label: 'Admin' },
  { value: 'home', label: 'Home' },
  { value: 'vimalmenon', label: 'Vimal Menon' },
];

const SORT_OPTIONS: { value: 'created_at' | 'priority' | 'status'; label: string }[] = [
  { value: 'created_at', label: 'Created Date' },
  { value: 'priority', label: 'Priority' },
  { value: 'status', label: 'Status' },
];

const PAGE_SIZE = 20;

const statusTone: Record<Status, 'info' | 'success' | 'danger' | 'warning' | 'neutral'> = {
  proposed: 'info',
  approved: 'success',
  rejected: 'danger',
  delayed: 'warning',
  converted: 'neutral',
};

const priorityTone: Record<Priority, 'danger' | 'warning' | 'info' | 'neutral'> = {
  high: 'danger',
  medium: 'warning',
  low: 'info',
};

export default function ImprovementsListPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [improvements, setImprovements] = useState<Improvement[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [showProposal, setShowProposal] = useState(false);
  const [conversionOpen, setConversionOpen] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Parse filters from URL
  const statusFilter = searchParams.get('status') || 'all';
  const priorityFilter = searchParams.get('priority') || 'all';
  const scopeFilter = searchParams.get('scope') || 'all';
  const proposerFilter = searchParams.get('proposer') || '';
  const categoryFilter = searchParams.get('category') || '';
  const sortField =
    (searchParams.get('sort') as 'created_at' | 'priority' | 'status') || 'created_at';
  const sortOrder = (searchParams.get('order') as 'asc' | 'desc') || 'desc';
  const page = parseInt(searchParams.get('page') || '1', 10);

  const fetchImprovements = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const filters: ImprovementFilters = {
        sort: sortField,
        order: sortOrder,
        limit: PAGE_SIZE,
        offset: (page - 1) * PAGE_SIZE,
      };
      if (statusFilter !== 'all') filters.status = [statusFilter as Status];
      if (priorityFilter !== 'all') filters.priority = [priorityFilter as Priority];
      if (scopeFilter !== 'all') filters.scope = scopeFilter as Scope;
      if (proposerFilter) filters.proposer = proposerFilter;
      if (categoryFilter) filters.category = categoryFilter;

      const response = await getImprovements(filters);
      setImprovements(response.items);
      setTotal(response.total);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load improvements');
    } finally {
      setLoading(false);
    }
  }, [
    statusFilter,
    priorityFilter,
    scopeFilter,
    proposerFilter,
    categoryFilter,
    sortField,
    sortOrder,
    page,
  ]);

  useEffect(() => {
    void fetchImprovements();
  }, [fetchImprovements]);

  const updateFilter = (key: string, value: string) => {
    const newParams = new URLSearchParams(searchParams);
    if (
      value === '' ||
      value === 'all' ||
      value === 'created_at' ||
      value === 'desc' ||
      value === '1'
    ) {
      newParams.delete(key);
    } else {
      newParams.set(key, value);
    }
    if (key !== 'page') {
      newParams.delete('page');
    }
    setSearchParams(newParams);
  };

  const toggleSort = () => {
    updateFilter('order', sortOrder === 'asc' ? 'desc' : 'asc');
  };

  const toggleSelect = (id: string) => {
    const newSelected = new Set(selectedIds);
    if (newSelected.has(id)) {
      newSelected.delete(id);
    } else {
      newSelected.add(id);
    }
    setSelectedIds(newSelected);
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === improvements.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(improvements.map((imp) => imp.id)));
    }
  };

  const selectedApproved = improvements.filter(
    (improvement) => selectedIds.has(improvement.id) && improvement.status === 'approved'
  );

  const handleConverted = (result: ConversionResponse) => {
    setConversionOpen(false);
    setSelectedIds(new Set());
    setSuccessMessage(
      result.epic_id
        ? `Improvements converted successfully. Created epic ${result.epic_id}.`
        : 'Improvements converted successfully.'
    );
    void fetchImprovements();
  };

  const totalPages = Math.ceil(total / PAGE_SIZE);
  const canConvert = selectedApproved.length > 0;
  const activeFilterCount = [
    statusFilter !== 'all',
    priorityFilter !== 'all',
    scopeFilter !== 'all',
    Boolean(proposerFilter),
    Boolean(categoryFilter),
  ].filter(Boolean).length;

  return (
    <AdminPageShell
      title="Improvements"
      description="Track and manage improvement proposals from agents"
      relatedLinks={[
        { to: '/work/stories', label: 'Work Stories' },
        { to: '/stories/backlog', label: 'Backlog' },
      ]}
    >
      <LiveRegion
        message={
          loading
            ? 'Loading improvements...'
            : error
              ? ''
              : `${total} ${total === 1 ? 'improvement' : 'improvements'} found${
                  activeFilterCount > 0
                    ? ` with ${activeFilterCount} active ${activeFilterCount === 1 ? 'filter' : 'filters'}`
                    : ''
                }`
        }
        politeness="polite"
        data-testid="improvements-result-announcement"
      />
      <div className="space-y-4">
        {/* Filters */}
        <Card>
          <div className="flex flex-wrap gap-3">
            <Select
              label="Status"
              value={statusFilter}
              onChange={(value) => updateFilter('status', value)}
              options={STATUS_OPTIONS}
              className="w-full sm:w-auto"
            />
            <Select
              label="Priority"
              value={priorityFilter}
              onChange={(value) => updateFilter('priority', value)}
              options={PRIORITY_OPTIONS}
              className="w-full sm:w-auto"
            />
            <Select
              label="Scope"
              value={scopeFilter}
              onChange={(value) => updateFilter('scope', value)}
              options={SCOPE_OPTIONS}
              className="w-full sm:w-auto"
            />
            <div className="min-w-0 w-full sm:w-48">
              <span className="text-xs text-muted">Proposer</span>
              <ClearableInput
                value={proposerFilter}
                onChange={(value) => updateFilter('proposer', value)}
                placeholder="Filter by proposer"
                aria-label="Filter by proposer"
                className="mt-1 w-full"
              />
            </div>
            <div className="min-w-0 w-full sm:w-48">
              <span className="text-xs text-muted">Category</span>
              <ClearableInput
                value={categoryFilter}
                onChange={(value) => updateFilter('category', value)}
                placeholder="Filter by category"
                aria-label="Filter by category"
                className="mt-1 w-full"
              />
            </div>
            <Select
              label="Sort by"
              value={sortField}
              onChange={(value) => updateFilter('sort', value)}
              options={SORT_OPTIONS}
              className="w-full sm:w-auto"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={toggleSort}
              className="mt-6"
              aria-label={`Sort ${sortOrder === 'asc' ? 'descending' : 'ascending'}`}
            >
              <ArrowUpDown className="mr-2 h-4 w-4" />
              {sortOrder === 'asc' ? 'Ascending' : 'Descending'}
            </Button>
          </div>
        </Card>

        {/* Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-sm text-muted" aria-live="polite" aria-atomic="true">
            {total} improvement{total !== 1 ? 's' : ''}
            {selectedIds.size > 0 && ` · ${selectedIds.size} selected`}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => setShowProposal(true)}>
              Propose Improvement
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setSuccessMessage(null);
                setConversionOpen(true);
              }}
              disabled={!canConvert}
            >
              Convert to Epic
            </Button>
          </div>
        </div>

        {successMessage && (
          <p
            role="status"
            aria-live="polite"
            aria-atomic="true"
            className="break-words rounded-card border border-success bg-success/5 p-3 text-sm text-success"
          >
            {successMessage}
          </p>
        )}

        {/* Content */}
        {loading ? (
          <Card>
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} rows={1} />
              ))}
            </div>
          </Card>
        ) : error ? (
          <ErrorNote onRetry={fetchImprovements}>{error}</ErrorNote>
        ) : improvements.length === 0 ? (
          <EmptyNote>No improvements found. Adjust filters or check back later.</EmptyNote>
        ) : (
          <Card className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="p-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      iconOnly
                      onClick={toggleSelectAll}
                      ariaLabel="Select all"
                      aria-pressed={selectedIds.size === improvements.length}
                    >
                      {selectedIds.size === improvements.length ? (
                        <CheckSquare className="h-4 w-4 text-primary" />
                      ) : (
                        <Square className="h-4 w-4" />
                      )}
                    </Button>
                  </th>
                  <th className="p-2">Title</th>
                  <th className="p-2">Proposer</th>
                  <th className="p-2">Status</th>
                  <th className="p-2">Priority</th>
                  <th className="p-2">Scope</th>
                </tr>
              </thead>
              <tbody>
                {improvements.map((imp) => (
                  <tr
                    key={imp.id}
                    tabIndex={0}
                    role="link"
                    aria-label={`View improvement ${imp.title}`}
                    className="cursor-pointer border-b border-border transition-colors hover:bg-surface-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
                    onClick={(event) => {
                      if ((event.target as HTMLElement).closest('button')) return;
                      navigate(`/work/stories/improvements/${imp.id}`);
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        navigate(`/work/stories/improvements/${imp.id}`);
                      }
                    }}
                  >
                    <td className="p-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        iconOnly
                        onClick={() => toggleSelect(imp.id)}
                        ariaLabel={`Select ${imp.title}`}
                        aria-pressed={selectedIds.has(imp.id)}
                      >
                        {selectedIds.has(imp.id) ? (
                          <CheckSquare className="h-4 w-4 text-primary" />
                        ) : (
                          <Square className="h-4 w-4" />
                        )}
                      </Button>
                    </td>
                    <td className="p-2 font-medium">{imp.title}</td>
                    <td className="p-2 text-muted">{imp.proposer}</td>
                    <td className="p-2">
                      <Badge tone={statusTone[imp.status]}>{imp.status}</Badge>
                    </td>
                    <td className="p-2">
                      <Badge tone={priorityTone[imp.priority]}>{imp.priority}</Badge>
                    </td>
                    <td className="p-2 text-muted">{imp.scope}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateFilter('page', String(page - 1))}
              disabled={page === 1}
            >
              Previous
            </Button>
            <span className="text-sm text-muted">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={() => updateFilter('page', String(page + 1))}
              disabled={page === totalPages}
            >
              Next
            </Button>
          </div>
        )}
      </div>
      <ImprovementProposalDialog
        open={showProposal}
        onClose={() => {
          setShowProposal(false);
          navigate('/work/improvements');
        }}
        onSubmitted={() => {
          setShowProposal(false);
          navigate('/work/improvements');
          void fetchImprovements();
        }}
      />
      {conversionOpen && selectedApproved.length > 0 && (
        <ImprovementConversionDialog
          improvements={selectedApproved}
          onClose={() => setConversionOpen(false)}
          onConverted={handleConverted}
        />
      )}
    </AdminPageShell>
  );
}
