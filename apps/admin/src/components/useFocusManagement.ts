import { FormEvent, MouseEvent, useEffect, useState } from 'react';
import { getFeatures } from '../lib/features';
import {
  activateFocusArea,
  addFocusArea,
  clearActiveFocus,
  deleteFocusArea,
  listFocusAreas,
  type FocusAreas,
} from '../lib/oracle';

type FocusMutation = 'activate' | 'delete' | 'clear' | 'add' | 'derive';

export function useFocusManagement({
  profiles = [],
  activeProfile,
}: {
  profiles?: { name: string; label?: string }[];
  activeProfile?: string;
}) {
  const preferredProfile =
    (activeProfile && (!profiles.length || profiles.some(({ name }) => name === activeProfile))
      ? activeProfile
      : profiles[0]?.name) || 'admin';
  const [chosenProfile, setChosenProfile] = useState('');
  const [loadedProfile, setLoadedProfile] = useState<string | null>(null);
  const [areas, setAreas] = useState<FocusAreas | null>(null);
  const [featureCatalog, setFeatureCatalog] = useState<string[]>([]);
  const [pending, setPending] = useState<{ action: FocusMutation; profile: string } | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState<string | null>(null);
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [name, setName] = useState('');
  const [feature, setFeature] = useState('');
  const [error, setError] = useState('');
  const selectedProfile =
    pending?.profile ??
    (profiles.some(({ name }) => name === chosenProfile) ? chosenProfile : preferredProfile);
  const mutation = pending?.action;
  const loading = loadedProfile !== selectedProfile;
  const busy = loading || pending !== null;
  const {
    focuses = [],
    active,
    features,
    inherited,
    version,
    fallback,
  } = loading ? {} : (areas ?? {});

  useEffect(() => {
    let current = true;
    setLoadedProfile(null);
    setAreas(null);
    setError('');
    setName('');
    setFeature('');
    setConfirmingDelete(null);
    setConfirmingClear(false);
    void listFocusAreas(selectedProfile)
      .then((result) => {
        if (current) setAreas(result);
      })
      .catch(() => {
        if (current) setError('Could not load focus areas.');
      })
      .finally(() => {
        if (current) setLoadedProfile(selectedProfile);
      });
    return () => {
      current = false;
    };
  }, [selectedProfile]);

  useEffect(() => {
    void getFeatures()
      .then((result) => {
        setFeatureCatalog([
          ...new Set(
            result
              .filter((entry) => entry.canonical_feature_key !== null)
              .map((entry) => entry.name)
          ),
        ]);
      })
      .catch(() => {});
  }, []);

  const mutate = async (
    action: FocusMutation,
    request: () => Promise<FocusAreas>,
    onSuccess?: () => void
  ) => {
    if (busy) return;
    setError('');
    setPending({ action, profile: selectedProfile });
    try {
      setAreas(await request());
      setConfirmingDelete(null);
      setConfirmingClear(false);
      onSuccess?.();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setPending(null);
    }
  };

  const activate = (focusName: string) =>
    void mutate('activate', () => activateFocusArea(focusName, undefined, selectedProfile));

  const remove = (event: MouseEvent<HTMLButtonElement>, focusName: string) => {
    event.stopPropagation();
    void mutate('delete', () => deleteFocusArea(focusName, selectedProfile));
  };

  const clear = () => void mutate('clear', () => clearActiveFocus(selectedProfile));

  const add = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setError('');

    const trimmedName = name.trim();

    if (!trimmedName) {
      setError('Focus name is required.');
      return;
    }

    if (focuses.some((focusName) => focusName.toLowerCase() === trimmedName.toLowerCase())) {
      setError(`Focus '${trimmedName}' already exists.`);
      return;
    }

    void mutate(
      'add',
      () => addFocusArea(trimmedName, feature || null, selectedProfile),
      () => {
        setName('');
        setFeature('');
      }
    );
  };

  const trimmedName = name.trim();
  const normalizedName = trimmedName.toLowerCase();
  const similarFocus =
    trimmedName &&
    focuses.find((focusName) => {
      const normalizedFocus = focusName.toLowerCase();
      return (
        normalizedFocus !== normalizedName &&
        (normalizedFocus.includes(normalizedName) || normalizedName.includes(normalizedFocus))
      );
    });
  return {
    preferredProfile,
    chosenProfile,
    setChosenProfile,
    selectedProfile,
    loading,
    busy,
    areas,
    focuses,
    active,
    features,
    inherited,
    version,
    fallback,
    error,
    pending,
    mutation,
    confirmingDelete,
    setConfirmingDelete,
    confirmingClear,
    setConfirmingClear,
    name,
    setName,
    feature,
    setFeature,
    featureCatalog,
    mutate,
    activate,
    remove,
    clear,
    add,
    trimmedName,
    normalizedName,
    similarFocus,
    loadedProfile,
  };
}
