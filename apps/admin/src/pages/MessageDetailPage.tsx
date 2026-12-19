import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Mail, Target, Trash2 } from 'lucide-react';
import { useHeliosData } from '../context/HeliosDataContext';
import { formatDate, formatTime } from '../lib/helios';
import type { Message } from '../lib/types';
import {
  Badge,
  Button,
  Card,
  EmptyNote,
  ErrorNote,
  RelatedLinks,
  Skeleton,
} from '../components/ui';

export function MessageDetailPage() {
  const navigate = useNavigate();
  const { messageId } = useParams();
  const { messages, msgLoading, msgError, fetchMessages, markRead, deleteMessage } =
    useHeliosData();
  const message = (messages ?? []).find((m: Message) => m.id === messageId) ?? null;

  if (msgLoading && !message) {
    return (
      <div className="w-full">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/messages')}
          className="mb-3 -ml-1 text-muted"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Messages
        </Button>
        <h2 className="mb-3 text-xl font-bold tracking-tight">Loading message…</h2>
        <Skeleton rows={4} />
      </div>
    );
  }

  if (!message) {
    return (
      <div className="w-full">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/messages')}
          className="mb-3 -ml-1 text-muted"
        >
          <ArrowLeft aria-hidden className="h-4 w-4" />
          Messages
        </Button>
        {msgError ? (
          <>
            <h2 className="mb-3 text-xl font-bold tracking-tight">Could not load message</h2>
            <ErrorNote onRetry={() => void fetchMessages()}>
              Could not load message: {msgError}
            </ErrorNote>
          </>
        ) : (
          <>
            <h2 className="mb-3 text-xl font-bold tracking-tight">Message not found</h2>
            <EmptyNote>Message not found. It may have been deleted from the inbox.</EmptyNote>
            <Button className="mt-3" onClick={() => navigate('/messages')}>
              Back to Inbox
            </Button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="w-full">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate('/messages')}
        className="mb-3 -ml-1 text-muted"
      >
        <ArrowLeft aria-hidden className="h-4 w-4" />
        Messages
      </Button>
      <RelatedLinks
        links={[
          { to: '/messages', label: 'Messages', icon: Mail },
          { to: '/leads', label: 'Leads', icon: Target },
        ]}
      />

      <Card as="article">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="break-words text-xl font-bold tracking-tight">{message.subject}</h2>
            <p className="mt-0.5 break-words text-sm text-muted">
              {message.name} &lt;{message.email}&gt;
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={message.read ? 'neutral' : 'primary'}>
              {message.read ? 'Read' : 'Unread'}
            </Badge>
            <span className="block text-right text-xs text-muted">
              <span className="block">{formatTime(message.created_at)}</span>
              <span className="block">{formatDate(message.created_at)}</span>
            </span>
          </div>
        </div>

        <div className="mt-4 whitespace-pre-wrap break-words rounded-lg bg-surface-muted/60 p-3 text-sm leading-relaxed">
          {message.message}
        </div>

        <div className="mt-4 flex flex-wrap gap-2">
          {!message.read && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                markRead(message.id);
                navigate('/messages');
              }}
            >
              <CheckCircle aria-hidden className="h-4 w-4" />
              Mark Read
            </Button>
          )}
          <Button
            variant="ghost"
            size="sm"
            className="border border-danger/40 text-danger hover:bg-danger/5"
            onClick={() => {
              if (globalThis.confirm('Delete this message?')) {
                deleteMessage(message.id);
                navigate('/messages');
              }
            }}
          >
            <Trash2 aria-hidden className="h-4 w-4" />
            Delete
          </Button>
        </div>
      </Card>
    </div>
  );
}
