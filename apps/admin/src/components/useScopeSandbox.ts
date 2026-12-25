import { useEffect, useState } from 'react';
import type { ScopeSnapshot } from './ScopeDiffView';
import {
  approveScopeSimulation,
  getOracleScope,
  rejectScopeSimulation,
  simulateScopeChange,
  type SimulationResult,
} from '../lib/oracle';

export function useScopeSandbox() {
  const [scopeText, setScopeText] = useState('');
  const [inScope, setInScope] = useState<string[]>([]);
  const [outOfScope, setOutOfScope] = useState<string[]>([]);
  const [currentScope, setCurrentScope] = useState<ScopeSnapshot | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState('');
  const [result, setResult] = useState<SimulationResult | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [approving, setApproving] = useState(false);
  const [confirmingApprove, setConfirmingApprove] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [confirmingReject, setConfirmingReject] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectError, setRejectError] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    void getOracleScope()
      .then((scope) => {
        setScopeText(scope.scope_text);
        setInScope(scope.in_scope);
        setOutOfScope(scope.out_of_scope);
        setCurrentScope({
          scope_text: scope.scope_text,
          in_scope: scope.in_scope,
          out_of_scope: scope.out_of_scope,
        });
        setLoaded(true);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Failed to load Oracle scope.');
      });
  }, []);

  const simulate = async () => {
    if (!scopeText.trim() || simulating) return;

    setSimulating(true);
    setError('');
    setRejectError('');
    setResult(null);
    setConfirmingApprove(false);
    setConfirmingReject(false);

    try {
      setResult(
        await simulateScopeChange({
          scope_text: scopeText.trim(),
          in_scope: inScope,
          out_of_scope: outOfScope,
        })
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to simulate scope change.');
    } finally {
      setSimulating(false);
    }
  };

  const approve = async () => {
    if (!result || result.status !== 'staged' || approving) return;

    setApproving(true);
    setError('');

    try {
      setResult(await approveScopeSimulation(result.id));
      setConfirmingApprove(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to approve scope simulation.');
    } finally {
      setApproving(false);
    }
  };

  const reject = async () => {
    if (!result || result.status !== 'staged' || rejecting) return;

    if (rejectReason.trim() === '') {
      setRejectError('A reason is required to reject the change.');
      return;
    }

    setRejecting(true);
    setRejectError('');
    setError('');

    try {
      setResult(await rejectScopeSimulation(result.id, rejectReason.trim()));
      setConfirmingReject(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject scope simulation.');
    } finally {
      setRejecting(false);
    }
  };

  return {
    scopeText,
    setScopeText,
    inScope,
    setInScope,
    outOfScope,
    setOutOfScope,
    currentScope,
    loaded,
    loadError,
    result,
    simulating,
    approving,
    confirmingApprove,
    setConfirmingApprove,
    rejecting,
    confirmingReject,
    setConfirmingReject,
    rejectReason,
    setRejectReason,
    rejectError,
    setRejectError,
    error,
    simulate,
    approve,
    reject,
  };
}
