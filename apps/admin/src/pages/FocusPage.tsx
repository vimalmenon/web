import { useCallback, useEffect, useState } from 'react';
import { Sparkles, Target } from 'lucide-react';
import { getFocus, setFocus, suggestFocus } from '../lib/helios';
import type { FocusSuggestion } from '../lib/helios';
import { Button, Card, ClearableInput, ErrorNote, PageHeader } from '../components/ui';

export default function FocusPage() {
  const [focus, setFocusValue] = useState<string | null>(null);
  const [focusInput, setFocusInput] = useState('');
  const [settingFocus, setSettingFocus] = useState(false);
  const [suggestedFocus, setSuggestedFocus] = useState<FocusSuggestion | null>(null);
  const [loadingFocus, setLoadingFocus] = useState(false);
  const [error, setError] = useState(false);

  const refreshFocus = useCallback(async () => {
    try {
      setFocusValue(await getFocus());
    } catch {
      // Focus is non-critical; keep it silent on initial load.
    }
  }, []);

  useEffect(() => {
    void refreshFocus();
  }, [refreshFocus]);

  const applyFocus = async (value: string) => {
    setSettingFocus(true);
    setError(false);
    try {
      setFocusValue(await setFocus(value));
      setFocusInput('');
      setSuggestedFocus(null);
    } catch {
      setError(true);
    } finally {
      setSettingFocus(false);
    }
  };

  const onSetFocus = async () => {
    const text = focusInput.trim();
    if (!text) return;
    await applyFocus(text);
  };

  const onSuggestFocus = async () => {
    setLoadingFocus(true);
    setError(false);
    try {
      setSuggestedFocus(await suggestFocus());
    } catch {
      setError(true);
    } finally {
      setLoadingFocus(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title="Focus" description="Set the product owner's current area of attention." />

      {error && <ErrorNote>Could not reach the product-owner backend.</ErrorNote>}

      <Card className="mt-6">
        <div className="flex items-center justify-between">
          <h3 className="flex items-center gap-2 text-sm font-semibold">
            <Target aria-hidden className="h-4 w-4 text-primary" />
            Focus
          </h3>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void onSuggestFocus()}
            disabled={loadingFocus}
          >
            <Sparkles aria-hidden className="h-3.5 w-3.5" />
            {loadingFocus ? 'Thinking…' : 'Suggest'}
          </Button>
        </div>
        {focus ? (
          <div className="mt-2 flex items-center justify-between gap-2">
            <p className="text-sm">
              <span className="font-medium text-foreground">{focus}</span>{' '}
              <span className="text-muted">— current focus</span>
            </p>
            <Button
              variant="ghost"
              size="sm"
              className="text-danger"
              onClick={() => void applyFocus('')}
              disabled={settingFocus}
            >
              {settingFocus ? 'Clearing…' : 'Clear'}
            </Button>
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted">
            No focus set — the PO suggests across the whole backlog.
          </p>
        )}
        <div className="mt-3 flex items-center gap-2">
          <ClearableInput
            value={focusInput}
            onChange={setFocusInput}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void onSetFocus();
            }}
            placeholder="e.g. Backup hardening, Admin PWA, vimalmenon.com"
            className="px-3 py-2"
          />
          <Button
            variant="primary"
            onClick={() => void onSetFocus()}
            disabled={settingFocus || !focusInput.trim()}
          >
            {settingFocus ? 'Setting…' : 'Set focus'}
          </Button>
        </div>
        {suggestedFocus && (
          <div className="mt-3 rounded border border-border bg-surface-muted p-3">
            <p className="text-sm font-medium text-foreground">{suggestedFocus.focus}</p>
            {suggestedFocus.reasoning && (
              <p className="mt-1 text-xs text-muted">{suggestedFocus.reasoning}</p>
            )}
            <Button
              variant="primary"
              size="sm"
              className="mt-2"
              onClick={() => void applyFocus(suggestedFocus.focus)}
              disabled={settingFocus}
            >
              Apply this focus
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
