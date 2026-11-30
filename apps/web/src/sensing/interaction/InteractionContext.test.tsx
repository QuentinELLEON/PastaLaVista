import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { InteractionProvider, useSectionSensing } from './InteractionContext';
import { InteractionRecorder } from './interactionRecorder';
import type { VisibilityObserver } from './visibility';

function Section({ id, label }: { id: string; label: string }) {
  return <div ref={useSectionSensing(id)}>{label}</div>;
}

describe('observation des sections', () => {
  function setup() {
    let now = 0;
    const recorder = new InteractionRecorder(() => now);
    const unobserve = vi.fn();
    const observe = vi.fn<VisibilityObserver>((_element, onChange) => {
      onChange(true);
      return unobserve;
    });
    const view = (id: string, label: string) => (
      <InteractionProvider recorder={recorder} observeVisibility={observe}>
        <Section id={id} label={label} />
      </InteractionProvider>
    );
    return { recorder, observe, unobserve, view, advance: (ms: number) => (now += ms) };
  }

  it('un nouveau rendu ne détache pas la section et ne crée pas de faux passage', () => {
    const { recorder, observe, unobserve, view, advance } = setup();
    const { rerender } = render(view('menu:a', 'un'));
    advance(2000);
    rerender(view('menu:a', 'deux'));
    expect(observe).toHaveBeenCalledOnce();
    expect(unobserve).not.toHaveBeenCalled();
    expect(recorder.events()).toEqual([]);
  });

  it('changer de section ou la retirer termine le passage', () => {
    const { recorder, view, advance } = setup();
    const { rerender, unmount } = render(view('menu:a', 'a'));
    advance(2000);
    rerender(view('menu:b', 'b'));
    advance(3000);
    unmount();
    expect(recorder.events()).toMatchObject([
      { type: 'sectionView', sectionId: 'menu:a', visibleMs: 2000 },
      { type: 'sectionView', sectionId: 'menu:b', visibleMs: 3000 },
    ]);
  });
});
