import useMergedRefs from '@restart/hooks/useMergedRefs';
import useEventCallback from '@restart/hooks/useEventCallback';
import useIsomorphicEffect from '@restart/hooks/useIsomorphicEffect';
import useMountEffect from '@restart/hooks/useMountEffect';
import React, { useRef, cloneElement, useState } from 'react';
import { TransitionComponent, TransitionProps } from './types';
import NoopTransition from './NoopTransition';
import RTGTransition from './RTGTransition';
import { getChildRef } from './utils';

export interface TransitionFunctionOptions {
  in: boolean;
  element: HTMLElement;
  initial: boolean;
  isStale: () => boolean;
}

export type TransitionHandler = (
  options: TransitionFunctionOptions,
) => void | Promise<void>;

export interface UseTransitionOptions {
  in: boolean;
  onTransition: TransitionHandler;
  initial?: boolean;
}

export function useTransition({
  in: inProp,
  onTransition,
}: UseTransitionOptions) {
  const ref = useRef<HTMLElement>(null);
  const isInitialRef = useRef(true);
  const handleTransition = useEventCallback(onTransition);

  useIsomorphicEffect(() => {
    if (!ref.current) {
      return undefined;
    }

    let stale = false;

    handleTransition({
      in: inProp,
      element: ref.current!,
      initial: isInitialRef.current,
      isStale: () => stale,
    });
    return () => {
      stale = true;
    };
  }, [inProp, handleTransition]);

  useIsomorphicEffect(() => {
    isInitialRef.current = false;
    // this is for strict mode
    return () => {
      isInitialRef.current = true;
    };
  }, []);

  return ref;
}

export interface ImperativeTransitionProps extends TransitionProps {
  transition: TransitionHandler;
  // eslint-disable-next-line react/no-unused-prop-types
  appear: true;
  // eslint-disable-next-line react/no-unused-prop-types
  mountOnEnter: true;
  // eslint-disable-next-line react/no-unused-prop-types
  unmountOnExit: true;
}

/**
 * Adapts an imperative transition function to a subset of the RTG `<Transition>` component API.
 *
 * ImperativeTransition does not support mounting options or `appear` at the moment, meaning
 * that it always acts like: `mountOnEnter={true} unmountOnExit={true} appear={true}`
 */
export default function ImperativeTransition({
  children,
  in: inProp,
  onEnter,
  onExited,
  onEntered,
  transition,
}: ImperativeTransitionProps) {
  const [exited, setExited] = useState(!inProp);

  // TODO: I think this needs to be in an effect
  if (inProp && exited) {
    setExited(false);
  }

  const ref = useTransition({
    in: !!inProp,
    onTransition: (options) => {
      const onFinish = () => {
        if (options.isStale()) return;

        if (options.in) {
          onEntered?.(options.element, options.initial);
        } else {
          setExited(true);
          onExited?.(options.element);
        }
      };

      if (options.in) onEnter?.(options.element, options.initial);

      Promise.resolve(transition(options)).then(onFinish, (error) => {
        if (!options.in) setExited(true);
        throw error;
      });
    },
  });

  // Closed before it mounted, so there is no exit to run. NoopTransition reports it the same way.
  useMountEffect(() => {
    if (!inProp) onExited?.(null!);
  });

  const combinedRef = useMergedRefs(ref, getChildRef(children));

  return exited && !inProp
    ? null
    : cloneElement(children, { ref: combinedRef });
}

export function renderTransition(
  component: TransitionComponent | undefined,
  runTransition: TransitionHandler | undefined,
  props: TransitionProps & Omit<ImperativeTransitionProps, 'transition'>,
) {
  if (component) {
    return <RTGTransition {...props} component={component} />;
  }
  if (runTransition) {
    return <ImperativeTransition {...props} transition={runTransition} />;
  }

  return <NoopTransition {...props} />;
}
