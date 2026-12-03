import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THRESHOLDS } from '../../adaptation/rules/thresholds.config';
import { useInactivity } from './useInactivity';

describe('useInactivity (L26 ; RU6 : délai d’inactivité allongé en mode guidé)', () => {
  const onReset = vi.fn();
  beforeEach(() => {
    onReset.mockReset();
    vi.useFakeTimers();
    vi.setSystemTime(0);
  });
  afterEach(() => vi.useRealTimers());

  const run = (timeoutMs: number) =>
    renderHook(() =>
      useInactivity({
        timeoutMs,
        warningMs: THRESHOLDS.inactivity.warningMs,
        enabled: true,
        onReset,
      }),
    );

  function wait(ms: number) {
    act(() => vi.advanceTimersByTime(ms));
  }

  const { standardMs, guidedMs, warningMs } = THRESHOLDS.inactivity;
  const warningSeconds = warningMs / 1000;

  it('standard : avertit après 60 s puis remet à zéro au bout de 20 s', () => {
    expect(standardMs).toBe(60_000);
    expect(warningMs).toBe(20_000);
    const { result } = run(standardMs);
    wait(standardMs - 1000);
    expect(result.current.secondsLeft).toBeNull();
    wait(1000);
    expect(result.current.secondsLeft).toBe(warningSeconds);
    expect(onReset).not.toHaveBeenCalled();
    wait(warningMs - 1);
    expect(onReset).not.toHaveBeenCalled();
    wait(1);
    expect(onReset).toHaveBeenCalledOnce();
  });

  it('guidé : le même silence de 60 s ne déclenche rien (120 s)', () => {
    const { result } = run(guidedMs);
    wait(standardMs + warningMs);
    expect(result.current.secondsLeft).toBeNull();
    expect(onReset).not.toHaveBeenCalled();
    wait(guidedMs - (standardMs + warningMs));
    expect(result.current.secondsLeft).toBe(warningSeconds);
  });

  it('« Je suis là » à 6 s de la fin relance le délai complet puis un avertissement complet', () => {
    const { result } = run(standardMs);
    wait(standardMs + warningMs - 6000);
    expect(result.current.secondsLeft).toBe(6);
    act(() => result.current.stay());
    expect(result.current.secondsLeft).toBeNull();
    wait(standardMs - 1);
    expect(result.current.secondsLeft).toBeNull();
    wait(1);
    expect(result.current.secondsLeft).toBe(warningSeconds);
    wait(warningMs - 1);
    expect(onReset).not.toHaveBeenCalled();
  });

  it('pendant l’avertissement, toucher ailleurs ne relance rien', () => {
    const { result } = run(standardMs);
    wait(standardMs + 5000);
    act(() => document.dispatchEvent(new Event('pointerdown')));
    expect(result.current.secondsLeft).toBe(warningSeconds - 5);
    wait(warningMs - 5000);
    expect(onReset).toHaveBeenCalledOnce();
  });

  it('un geste avant l’avertissement relance le délai', () => {
    const { result } = run(standardMs);
    wait(standardMs - 1000);
    act(() => document.dispatchEvent(new WheelEvent('wheel')));
    wait(standardMs - 1);
    expect(result.current.secondsLeft).toBeNull();
    wait(1);
    expect(result.current.secondsLeft).toBe(warningSeconds);
  });

  it('inactif tant qu’aucune session n’est ouverte (écran d’accueil)', () => {
    const { result } = renderHook(() =>
      useInactivity({ timeoutMs: 1000, warningMs: 1000, enabled: false, onReset }),
    );
    wait(60_000);
    expect(result.current.secondsLeft).toBeNull();
    expect(onReset).not.toHaveBeenCalled();
  });

  type Policy = { timeoutMs: number; warningMs: number };
  const standardPolicy: Policy = { timeoutMs: standardMs, warningMs };
  const runWithPolicy = () =>
    renderHook((policy: Policy) => useInactivity({ ...policy, enabled: true, onReset }), {
      initialProps: standardPolicy,
    });

  it('un changement de politique avant l’avertissement conserve la dernière interaction', () => {
    const { result, rerender } = runWithPolicy();
    wait(50_000);
    rerender({ timeoutMs: guidedMs, warningMs });
    wait(guidedMs - 50_000 - 1);
    expect(result.current.secondsLeft).toBeNull();
    wait(1);
    expect(result.current.secondsLeft).toBe(warningSeconds);
  });

  it('un changement de politique pendant l’avertissement ne raccourcit pas le compte à rebours', () => {
    const { result, rerender } = runWithPolicy();
    wait(standardMs + 4000);
    expect(result.current.secondsLeft).toBe(warningSeconds - 4);
    rerender({ timeoutMs: 1000, warningMs: 1000 });
    expect(result.current.secondsLeft).toBe(warningSeconds - 4);
    wait(warningMs - 4000 - 1);
    expect(onReset).not.toHaveBeenCalled();
    wait(1);
    expect(onReset).toHaveBeenCalledOnce();
  });
});
