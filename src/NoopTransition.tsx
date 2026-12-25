import useEventCallback from '@restart/hooks/useEventCallback';
import useMergedRefs from '@restart/hooks/useMergedRefs';
import { cloneElement, useEffect, useRef } from 'react';
import type { TransitionProps } from './types.js';
import { getChildRef } from './utils.js';

function NoopTransition({
  children,
  in: inProp,
  onEnter,
  onExited,
  mountOnEnter,
  unmountOnExit,
}: TransitionProps) {
  const ref = useRef(null);
  const hasEnteredRef = useRef(inProp);
  const isAppearingRef = useRef(!!inProp);
  const handleEnter = useEventCallback(onEnter);
  const handleExited = useEventCallback(onExited);

  useEffect(() => {
    if (inProp) {
      hasEnteredRef.current = true;
      handleEnter(ref.current!, isAppearingRef.current);
    } else {
      isAppearingRef.current = false;
      if (hasEnteredRef.current) handleExited(ref.current!);
    }
  }, [inProp, handleEnter, handleExited]);

  const combinedRef = useMergedRefs(ref, getChildRef(children));

  const child = cloneElement(children, { ref: combinedRef });

  if (inProp) return child;

  if (unmountOnExit) {
    return null;
  }
  if (!hasEnteredRef.current && mountOnEnter) {
    return null;
  }

  return child;
}

export default NoopTransition;
