import * as React from 'react';
import useMountEffect from '@restart/hooks/useMountEffect';
import useRTGTransitionProps, {
  TransitionProps,
} from './useRTGTransitionProps';

export type RTGTransitionProps = TransitionProps & {
  component: React.ElementType;
};

// Normalizes Transition callbacks when nodeRef is used.
const RTGTransition = React.forwardRef<any, RTGTransitionProps>(
  ({ component: Component, ...props }, ref) => {
    const transitionProps = useRTGTransitionProps(props);

    // Closed before it mounted, so there is no exit to run. NoopTransition reports it the same way.
    useMountEffect(() => {
      if (!props.in) props.onExited?.(null!);
    });

    return <Component ref={ref} {...transitionProps} />;
  },
);

export default RTGTransition;
