import ownerDocument from 'dom-helpers/ownerDocument';
import canUseDOM from 'dom-helpers/canUseDOM';
import { useState, useEffect } from 'react';
import useWindow from './useWindow.js';
import type { VirtualElement } from './usePopper.js';

export type DOMContainer<T extends HTMLElement | VirtualElement = HTMLElement> =

    | T
    | React.RefObject<T | null>
    | null
    | (() => T | React.RefObject<T | null> | null);

export const resolveContainerRef = <T extends HTMLElement | VirtualElement>(
  ref: DOMContainer<T> | undefined,
  document?: Document,
): T | HTMLBodyElement | null => {
  if (!canUseDOM) return null;
  if (ref == null) return (document || ownerDocument()).body as HTMLBodyElement;
  if (typeof ref === 'function') ref = ref();

  if (ref && 'current' in ref) ref = ref.current;
  if (ref && ('nodeType' in ref || 'getBoundingClientRect' in ref)) return ref;

  return null;
};

export default function useWaitForDOMRef<
  T extends HTMLElement | VirtualElement = HTMLElement,
>(
  ref: DOMContainer<T> | undefined,
  onResolved?: (element: T | HTMLBodyElement) => void,
) {
  const window = useWindow();
  const [resolvedRef, setRef] = useState(() =>
    resolveContainerRef(ref, window?.document),
  );

  if (!resolvedRef) {
    const earlyRef = resolveContainerRef(ref);
    if (earlyRef) setRef(earlyRef);
  }

  useEffect(() => {
    if (onResolved && resolvedRef) {
      onResolved(resolvedRef);
    }
  }, [onResolved, resolvedRef]);

  // A stable ref or callback can point to a different node after a commit.
  useEffect(() => {
    const nextRef = resolveContainerRef(ref);
    if (nextRef !== resolvedRef) {
      setRef(nextRef);
    }
  });

  return resolvedRef;
}
