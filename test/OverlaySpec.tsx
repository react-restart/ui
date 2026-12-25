import * as React from 'react';
import { flushSync } from 'react-dom';
import { act, render, waitFor } from '@testing-library/react';
import Transition from 'react-transition-group/Transition';

import { describe, expect, it } from 'vitest';
import Overlay, { OverlayProps } from '../src/Overlay';

const transitions = [
  ['no transition', {}],
  [
    'a transition',
    { transition: (props: any) => <Transition {...props} timeout={0} /> },
  ],
  ['runTransition', { runTransition: () => {} }],
] as const;

describe('<Overlay>', () => {
  describe('transition callbacks', () => {
    function Wrapper(props: Partial<OverlayProps>) {
      const container = React.useRef<HTMLDivElement>(null);

      return (
        <>
          <Overlay target={document.body} container={container} {...props}>
            {(overlayProps) => <div {...overlayProps}>Overlay</div>}
          </Overlay>
          <div ref={container} />
        </>
      );
    }

    it.each(transitions)(
      'should call onEnter when it opens and onExited after it closes, with %s',
      async (_, transitionProps) => {
        const calls: string[] = [];
        const props = {
          ...transitionProps,
          onEnter: () => calls.push('enter'),
          onExited: () => calls.push('exited'),
        };

        const { rerender } = render(<Wrapper {...props} show />);

        await waitFor(() => expect(calls).toEqual(['enter']));

        rerender(<Wrapper {...props} show={false} />);

        await waitFor(() => expect(calls).toEqual(['enter', 'exited']));
      },
    );

    it.each(transitions)(
      'should not call onEnter or onExited when it closes right after the render that mounts its container, with %s',
      async (_, transitionProps) => {
        const calls: string[] = [];
        const props = {
          ...transitionProps,
          onEnter: () => calls.push('enter'),
          onExited: () => calls.push('exited'),
        };

        await act(async () => {
          const { rerender } = flushSync(() =>
            render(<Wrapper {...props} show />),
          );
          flushSync(() => rerender(<Wrapper {...props} show={false} />));
          await new Promise((resolve) => {
            setTimeout(resolve, 20);
          });
        });

        expect(calls).toEqual([]);
      },
    );
  });
});
