import type { InteractionRecorder } from './interactionRecorder';

/** Branche le journal sur la page ; renvoie la fonction qui le débranche. */
export function attachInteractionListeners(recorder: InteractionRecorder): () => void {
  const onPointerDown = (event: PointerEvent) =>
    recorder.pointerDown(event.target, event.clientX, event.clientY);
  const onClick = (event: MouseEvent) => recorder.click(event.target, event.detail > 0);
  // « scroll » ne remonte pas : la phase de capture voit aussi les zones défilantes internes
  const onScroll = (event: Event) => {
    const target = event.target instanceof Document ? event.target.scrollingElement : event.target;
    if (target instanceof Element) recorder.scrolled(target, target.scrollTop);
  };
  // Fermer un panneau ne constitue pas un retour dans les étapes de la commande.
  const onHistory = (event: PopStateEvent) => {
    if (document.querySelector('[data-history-overlay]') || event.state?.usr?.dietaryOrigin) return;
    recorder.back('history');
  };

  document.addEventListener('pointerdown', onPointerDown, true);
  document.addEventListener('click', onClick, true);
  document.addEventListener('scroll', onScroll, { capture: true, passive: true });
  window.addEventListener('popstate', onHistory);
  return () => {
    document.removeEventListener('pointerdown', onPointerDown, true);
    document.removeEventListener('click', onClick, true);
    document.removeEventListener('scroll', onScroll, true);
    window.removeEventListener('popstate', onHistory);
  };
}
