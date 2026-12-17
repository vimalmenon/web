import { useEffect, useState } from 'react';
import {
  ALERT_CHANNELS,
  getAlertRouting,
  updateAlertRouting,
  type AlertRoutingTier,
} from '../lib/helios';
import { Badge, Button, Card, ErrorNote, Input, Skeleton } from './ui';

const TIER_ORDER: AlertRoutingTier['tier'][] = ['critical', 'warning', 'info'];

export default function AlertRoutingSettings() {
  const [tiers, setTiers] = useState<AlertRoutingTier[] | null>(null);
  const [draft, setDraft] = useState<Record<string, AlertRoutingTier>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [savedTier, setSavedTier] = useState<string | null>(null);

  useEffect(() => {
    void getAlertRouting()
      .then((loaded) => {
        setTiers(loaded);
        setDraft(Object.fromEntries(loaded.map((tier) => [tier.tier, tier])));
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Failed to load alert routing settings.');
      });
  }, []);

  const toggleChannel = (tier: AlertRoutingTier['tier'], channel: string) => {
    setDraft((current) => {
      const selected = current[tier].channels.includes(channel);

      return {
        ...current,
        [tier]: {
          ...current[tier],
          channels: selected
            ? current[tier].channels.filter((item) => item !== channel)
            : [...current[tier].channels, channel],
        },
      };
    });
  };

  const setField = (
    tier: AlertRoutingTier['tier'],
    key: 'ack_minutes' | 'escalate_to' | 'business_hours_only' | 'enabled',
    value: number | string | boolean
  ) => {
    setDraft((current) => ({
      ...current,
      [tier]: { ...current[tier], [key]: value },
    }));
  };

  const save = async (tier: AlertRoutingTier['tier']) => {
    setSaving(tier);
    setError('');

    try {
      const current = draft[tier];
      const updated = await updateAlertRouting(tier, {
        channels: current.channels,
        ack_minutes: current.ack_minutes,
        escalate_to: current.escalate_to,
        business_hours_only: current.business_hours_only,
        enabled: current.enabled,
      });

      setTiers(
        (currentTiers) =>
          currentTiers?.map((item) => (item.tier === tier ? updated : item)) ?? [updated]
      );
      setDraft((currentDraft) => ({ ...currentDraft, [tier]: updated }));
      setSavedTier(tier);

      setTimeout(
        () => setSavedTier((currentTier) => (currentTier === tier ? null : currentTier)),
        2000
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : `Failed to save ${tier} routing settings.`);
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="space-y-4">
      {error && <ErrorNote>{error}</ErrorNote>}

      {tiers === null && !error ? (
        <Skeleton />
      ) : (
        TIER_ORDER.filter((tier) => draft[tier]).map((tier) => {
          const current = draft[tier];
          const tone = tier === 'critical' ? 'danger' : tier === 'warning' ? 'warning' : 'info';

          return (
            <Card key={tier}>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-lg font-semibold capitalize">{tier}</h2>
                  <Badge tone={tone}>{tier}</Badge>
                </div>

                <label className="flex items-center gap-2 text-sm text-muted">
                  <input
                    type="checkbox"
                    checked={current.enabled}
                    onChange={(event) => setField(tier, 'enabled', event.target.checked)}
                    aria-label={`${tier} enabled`}
                  />
                  Enabled
                </label>
              </div>

              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-sm font-medium">Channels</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {ALERT_CHANNELS.map((channel) => (
                      <label key={channel} className="flex items-center gap-2 text-sm text-muted">
                        <input
                          type="checkbox"
                          checked={current.channels.includes(channel)}
                          onChange={() => toggleChannel(tier, channel)}
                          aria-label={`${tier} channels ${channel}`}
                        />
                        {channel}
                      </label>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-4">
                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-muted">Ack SLA (minutes)</span>
                    <Input
                      type="number"
                      min={0}
                      value={current.ack_minutes}
                      onChange={(event) =>
                        setField(tier, 'ack_minutes', Number(event.target.value))
                      }
                      aria-label={`${tier} ack minutes`}
                    />
                  </label>

                  <label className="flex flex-col gap-1 text-sm">
                    <span className="text-muted">Escalate to</span>
                    <select
                      value={current.escalate_to}
                      onChange={(event) => setField(tier, 'escalate_to', event.target.value)}
                      aria-label={`${tier} escalate to`}
                      className="h-11 rounded border border-border bg-surface px-2 py-1.5 text-foreground focus:border-primary focus:outline-none"
                    >
                      <option value="primary">Primary</option>
                      <option value="secondary">Secondary</option>
                      <option value="none">None</option>
                    </select>
                  </label>

                  <label className="flex items-center gap-2 self-end pb-2 text-sm text-muted">
                    <input
                      type="checkbox"
                      checked={current.business_hours_only}
                      onChange={(event) =>
                        setField(tier, 'business_hours_only', event.target.checked)
                      }
                      aria-label={`${tier} business hours`}
                    />
                    Business hours only
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => void save(tier)}
                    disabled={saving === tier}
                    className="h-11"
                  >
                    Save {tier}
                  </Button>

                  {savedTier === tier && <span className="text-sm text-success">Saved ✓</span>}
                </div>
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}

// TODO(a11y-contrast, COM-2141): WCAG AA contrast / colour-only audit of
// AlertRoutingSettings.tsx (audit 2026-12-18). Contrast failures:
// - `text-success` #16a34a on `bg-surface` #ffffff = 3.30:1 (< 4.5:1 for the
//   normal-size "Saved ✓" text-sm label; passes only the 3:1 large-text
//   threshold, which does not apply). Use text-success-dark #15803d (5.02:1).
// - Escalate-to `<select>` `border-border` #e2e8f0 on `bg-surface` #ffffff =
//   1.23:1 (< 3:1 UI boundary).
// Passing: text-foreground labels and text-muted on bg-surface 4.76:1; Badge
// tone text on tints >= 4.68:1.
// Colour-only signalling: none found — "Saved ✓" includes text and a checkmark;
// tier Badges include their tier text label.
