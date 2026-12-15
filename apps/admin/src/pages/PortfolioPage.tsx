import { usePortfolio } from '../hooks/usePortfolio';
import type { PortfolioHolding } from '../hooks/usePortfolio';
import { Network, RefreshCw } from 'lucide-react';
import DataTable from '../components/ui/DataTable';
import type { Column } from '../components/ui/DataTable';
import { Button, Card, ErrorNote, PageHeader, RelatedLinks } from '../components/ui';

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
  }).format(value);
}

function formatPct(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

// Numeric cells are right-aligned and use tabular figures, so decimal points
// stack in a straight column instead of drifting with proportional numerals.
const numCell = 'text-right tabular-nums';

const columns: Column<PortfolioHolding>[] = [
  {
    key: 'ticker',
    header: 'Ticker',
    className: 'font-semibold',
  },
  { key: 'name', header: 'Company', className: 'whitespace-normal break-words' },
  {
    key: 'shares',
    header: 'Qty',
    className: numCell,
    render: (row) => (
      <>
        {row.shares.toLocaleString()}
        {row.unit && row.unit !== 'shares' ? ` ${row.unit}` : ''}
      </>
    ),
  },
  {
    key: 'price',
    header: 'Price',
    className: numCell,
    render: (row) => formatCurrency(row.price),
  },
  {
    // Only holdings with a known purchase price show a cost; the rest render an
    // em dash rather than a fabricated basis.
    key: 'cost_basis',
    header: 'Cost',
    className: `${numCell} text-muted`,
    render: (row) =>
      row.cost_basis === null || row.cost_basis === undefined
        ? '—'
        : formatCurrency(row.cost_basis),
  },
  {
    // What the position actually cost — cost basis × quantity, as opposed to
    // what it is worth now.
    key: 'cost_value',
    header: 'Invested',
    className: `${numCell} text-muted`,
    render: (row) =>
      row.cost_value === null || row.cost_value === undefined
        ? '—'
        : formatCurrency(row.cost_value),
  },
  {
    key: 'change_pct',
    header: 'Change %',
    className: numCell,
    render: (row) => (
      <span className={row.change_pct >= 0 ? 'text-success' : 'text-danger'}>
        {formatPct(row.change_pct)}
      </span>
    ),
  },
  {
    key: 'change_dollar',
    header: 'Change €',
    className: numCell,
    render: (row) => (
      <span className={row.change_dollar >= 0 ? 'text-success' : 'text-danger'}>
        {formatCurrency(row.change_dollar)}
      </span>
    ),
  },
  {
    key: 'total_value',
    header: 'Total Value',
    className: numCell,
    render: (row) => formatCurrency(row.total_value),
  },
  {
    key: 'total_pnl',
    header: 'P&L',
    className: `${numCell} font-semibold`,
    render: (row) => (
      <span className={row.total_pnl >= 0 ? 'text-success' : 'text-danger'}>
        {formatCurrency(row.total_pnl)}
      </span>
    ),
  },
  {
    // Gain since purchase. Rendered as "+23.96% (+€11,289.82)"; an em dash where
    // no cost basis exists.
    key: 'total_return_pct',
    header: 'Return',
    className: numCell,
    render: (row) => {
      const pct = row.total_return_pct;
      if (pct === null || pct === undefined) {
        return <span className="text-muted">—</span>;
      }
      const abs = row.total_return ?? 0;
      return (
        <span className={pct >= 0 ? 'font-semibold text-success' : 'font-semibold text-danger'}>
          {formatPct(pct)} <span className="font-normal opacity-75">({formatCurrency(abs)})</span>
        </span>
      );
    },
  },
];

export function PortfolioPage() {
  const { data, loading, error, refresh } = usePortfolio();
  const holdings = data?.holdings ?? [];

  return (
    <div>
      <PageHeader title="Portfolio" />
      <RelatedLinks links={[{ to: '/architecture', label: 'Architecture', icon: Network }]} />

      {error && (
        <div className="mb-4">
          <ErrorNote>{error}</ErrorNote>
        </div>
      )}

      {/* Summary cards */}
      {data && (
        <ul className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <Card as="li">
            <p className="text-[11px] uppercase tracking-wide text-muted">Total Value</p>
            <p className="mt-1 text-xl font-semibold">{formatCurrency(data.total_value)}</p>
          </Card>
          <Card as="li">
            <p className="text-[11px] uppercase tracking-wide text-muted">Today&rsquo;s P&amp;L</p>
            <p
              className={`mt-1 text-xl font-semibold ${
                data.total_pnl >= 0 ? 'text-success' : 'text-danger'
              }`}
            >
              {formatCurrency(data.total_pnl)}
            </p>
          </Card>
          <Card as="li">
            <p className="text-[11px] uppercase tracking-wide text-muted">Market</p>
            <p className="mt-1 text-xl font-semibold">
              {data.market_open === null ? '—' : data.market_open ? '🟢 Open' : '🔴 Closed'}
            </p>
          </Card>
        </ul>
      )}

      {/* Table */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          {data ? `Updated ${new Date(data.updated_at).toLocaleTimeString()}` : 'Loading…'}
        </p>
        <Button size="sm" onClick={refresh} disabled={loading}>
          <RefreshCw aria-hidden className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      <DataTable
        columns={columns}
        rows={holdings}
        rowKey={(row) => row.ticker}
        loading={loading}
        emptyLabel="No holdings in the portfolio yet."
      />
    </div>
  );
}
