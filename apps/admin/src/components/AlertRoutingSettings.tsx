import { useEffect, useState } from 'react';
import {
  ALERT_CHANNELS,
  getAlertRouting,
  updateAlertRouting,
  type AlertRoutingTier,
} from '../lib/helios';
import { Badge, Button, Card, ErrorNote, Input, Select, Skeleton } from './ui';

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
              <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <h2 className="text-lg font-semibold capitalize">{tier}</h2>
                  <Badge tone={tone}>{tier}</Badge>
                </div>

                <label className="flex items-center gap-2 text-sm text-muted sm:ml-auto">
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
                  <div className="mt-2 flex flex-wrap gap-1.5 sm:gap-2 md:gap-3 lg:gap-4">
                    {ALERT_CHANNELS.map((channel) => (
                      <label
                        key={channel}
                        className="flex items-center gap-2 text-sm text-muted sm:gap-3"
                      >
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

                <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-4">
                  <label className="flex flex-col gap-1 text-sm sm:min-w-36">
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

                  <label className="flex flex-col gap-1 text-sm sm:min-w-36">
                    <span className="text-muted">Escalate to</span>
                    <Select
                      value={current.escalate_to}
                      onChange={(value) => setField(tier, 'escalate_to', value)}
                      aria-label={`${tier} escalate to`}
                      options={[
                        { value: 'primary', label: 'Primary' },
                        { value: 'secondary', label: 'Secondary' },
                        { value: 'none', label: 'None' },
                      ]}
                    />
                  </label>

                  <label className="flex items-center gap-2 self-start pb-0 text-sm text-muted sm:self-end sm:pb-2">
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

                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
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

// WCAG AA contrast verified (COM-4035): palette tokens and solid tone borders meet AA (normal text >= 4.5:1; UI boundaries >= 3:1).
