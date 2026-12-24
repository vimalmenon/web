import { useNavigate } from 'react-router-dom';
import { EyeOff, RefreshCw, Target, Trash2 } from 'lucide-react';
import { useHeliosData } from '../context/HeliosDataContext';
import { formatTime, formatDate } from '../lib/helios';
import type { Message } from '../lib/types';
import { AdminPageShell, Button, Tooltip, TooltipContent, TooltipTrigger } from '../components/ui';
import DataTable, { type Column } from '../components/ui/DataTable';

interface MessageRow {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  read: boolean;
  created_at: string;
}

export function MessagesPage() {
  const navigate = useNavigate();
  const { messages, msgLoading, msgError, fetchMessages, markRead, deleteMessage } =
    useHeliosData();

  const columns: Column<MessageRow>[] = [
    {
      key: 'read',
      header: 'Read',
      className: 'w-16',
      render: (row) => (
        <span
          className={[
            'block h-2.5 w-2.5 rounded-full',
            row.read ? 'bg-surface-muted' : 'bg-primary',
          ].join(' ')}
        >
          <span className="sr-only">{row.read ? 'Read' : 'Unread'}</span>
        </span>
      ),
    },
    {
      key: 'name',
      header: 'From',
      render: (row) => <span className="block max-w-full truncate font-medium">{row.name}</span>,
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => <span className="block max-w-full truncate text-muted">{row.email}</span>,
    },
    {
      key: 'subject',
      header: 'Subject',
      render: (row) => <span className="block max-w-full truncate">{row.subject}</span>,
    },
    {
      key: 'created_at',
      header: 'Received',
      className: 'w-40',
      render: (row) => (
        <span className="block leading-tight">
          <span className="block text-xs">{formatTime(row.created_at)}</span>
          <span className="block text-xs text-muted">{formatDate(row.created_at)}</span>
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      className: 'w-24',
      render: (row) => (
        <span className="flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={`Mark message from ${row.name} as read`}
                className="rounded p-1 text-muted transition-colors hover:bg-surface-muted hover:text-foreground"
                onClick={(event) => {
                  event.stopPropagation();
                  markRead(row.id);
                }}
              >
                <EyeOff aria-hidden className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Mark Read</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={`Delete message from ${row.name}`}
                className="rounded p-1 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
                onClick={(event) => {
                  event.stopPropagation();
                  if (globalThis.confirm(`Delete message from ${row.name}?`)) {
                    deleteMessage(row.id);
                  }
                }}
              >
                <Trash2 aria-hidden className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent>Delete</TooltipContent>
          </Tooltip>
        </span>
      ),
    },
  ];

  const rows: MessageRow[] = (messages ?? []).map((m: Message) => ({
    id: m.id,
    name: m.name,
    email: m.email,
    subject: m.subject,
    message: m.message,
    read: m.read,
    created_at: m.created_at,
  }));

  return (
    <AdminPageShell
      title="Inbox"
      description="Everything sent through the contact form."
      actions={
        <Button variant="outline" size="sm" onClick={fetchMessages}>
          <RefreshCw aria-hidden className="h-4 w-4" />
          Refresh
        </Button>
      }
      relatedLinks={[{ to: '/leads', label: 'Leads', icon: Target }]}
    >
      <DataTable
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        loading={msgLoading}
        error={msgError}
        onRetry={() => void fetchMessages()}
        emptyLabel="No messages yet."
        onRowClick={(row) => navigate(`/work/messages/${row.id}`)}
        initialPageSize={20}
        pageSizeOptions={[10, 20, 50]}
      />
    </AdminPageShell>
  );
}
