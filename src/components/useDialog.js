import { useEffect, useRef } from 'react';

/**
 * What every dialog needs: Escape closes it, focus moves into it when it opens and returns to where it was
 * when it closes, and Tab stays inside it. Returns a ref for the dialog element.
 *   const ref = useDialog(onClose);   <div ref={ref} role="dialog" aria-modal="true" ...>
 * Pass onClose = null for a dialog that must be answered (Escape then does nothing).
 */
export function useDialog(onClose) {
  const ref = useRef(null);
  const close = useRef(onClose);
  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const before = document.activeElement;
    const el = ref.current;
    const focusables = () => [...(el?.querySelectorAll('button:not([disabled]), input, [tabindex="0"]') ?? [])];
    // the first field or button, unless something inside already took the focus (autoFocus)
    if (el && !el.contains(document.activeElement)) (el.querySelector('input') ?? focusables()[0])?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape' && close.current) { e.stopPropagation(); close.current(); return; }
      if (e.key !== 'Tab') return;
      const list = focusables();
      if (list.length === 0) return;
      const first = list[0], last = list.at(-1);
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      if (before && typeof before.focus === 'function' && document.contains(before)) before.focus();
    };
  }, []);

  return ref;
}
