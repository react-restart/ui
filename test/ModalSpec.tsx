import * as React from 'react';

import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { expect, vi, describe, it, beforeEach, afterEach } from 'vitest';
import Modal, { ModalHandle } from '../src/Modal';
import { OPEN_DATA_ATTRIBUTE } from '../src/ModalManager';
import Overlay from '../src/Overlay';

describe('<Modal>', () => {
  let attachTo: HTMLElement;

  beforeEach(() => {
    attachTo = document.createElement('div');
    document.body.appendChild(attachTo);
  });

  afterEach(() => {
    attachTo.remove();
  });

  const getDialog = () => screen.getByRole('dialog');

  it('should render the modal content', () => {
    render(
      <Modal show>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    expect(getDialog().querySelectorAll('strong')).toHaveLength(1);
  });

  it('should disable scrolling on the modal container while open', async () => {
    const modal = React.createRef<ModalHandle>();

    function Container() {
      const [isOpen, setIsOpen] = React.useState(true);
      return (
        <Modal
          ref={modal}
          show={isOpen}
          onHide={() => setIsOpen(false)}
          renderBackdrop={(p) => <div data-backdrop {...p} />}
        >
          <strong>Message</strong>
        </Modal>
      );
    }

    render(<Container />, { container: attachTo });

    const modalContainer = document.body;

    const backdrop = modal.current!.backdrop;

    await waitFor(() =>
      expect(modalContainer.style.overflow).toEqual('hidden'),
    );

    await userEvent.click(backdrop!);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    expect(modalContainer.style.overflow).toEqual('');
  });

  it('should fire backdrop click callback', async () => {
    const onClickSpy = vi.fn();
    const modal = React.createRef<ModalHandle>();

    render(
      <Modal show onBackdropClick={onClickSpy} ref={modal}>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    await userEvent.click(modal.current!.backdrop!);

    expect(onClickSpy).toHaveBeenCalledOnce();
  });

  it('should close the modal when the backdrop is clicked', async () => {
    const spy = vi.fn();
    const modal = React.createRef<ModalHandle>();

    render(
      <Modal show onHide={spy} ref={modal}>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    await userEvent.click(modal.current!.backdrop!);

    expect(spy).toHaveBeenCalledOnce();
  });

  it('should not close the modal when the "static" backdrop is clicked', async () => {
    const spy = vi.fn();
    const modal = React.createRef<ModalHandle>();

    render(
      <Modal show onHide={spy} backdrop="static" ref={modal}>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    await userEvent.click(modal.current!.backdrop!);

    expect(spy).not.toHaveBeenCalled();
  });

  it('should close the modal when the esc key is pressed', () => {
    const spy = vi.fn();

    render(
      <Modal show onHide={spy}>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    fireEvent.keyDown(document.body, { key: 'Escape', keyCode: 27 });
    expect(spy).toHaveBeenCalled();
  });

  it('should not trigger onHide if e.preventDefault() called', () => {
    const spy = vi.fn();
    const modal = React.createRef<ModalHandle>();
    const onEscapeKeyDown = (e: any) => {
      e.preventDefault();
    };

    render(
      <Modal show onHide={spy} onEscapeKeyDown={onEscapeKeyDown} ref={modal}>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    fireEvent.keyDown(document.body, { key: 'Escape', keyCode: 27 });
    expect(spy).not.toHaveBeenCalled();
  });

  it('should add role to child', () => {
    render(
      <Modal show>
        <div>Message</div>
      </Modal>,
      { container: attachTo },
    );

    expect(getDialog().firstElementChild!.getAttribute('role')).toEqual(
      'document',
    );
  });

  it('should allow custom rendering', () => {
    render(
      <Modal
        show
        renderDialog={(props) => (
          <div {...props} role="group" data-testid="group">
            Message
          </div>
        )}
      />,
      { container: attachTo },
    );

    expect(screen.getByTestId('group').getAttribute('role')).toEqual('group');
  });

  it('should unbind listeners when unmounted', () => {
    const { rerender } = render(
      <div>
        <Modal show>
          <strong>Foo bar</strong>
        </Modal>
      </div>,
      { container: attachTo },
    );

    expect(document.body.hasAttribute(OPEN_DATA_ATTRIBUTE)).toEqual(true);

    rerender(null);

    expect(document.body.hasAttribute(OPEN_DATA_ATTRIBUTE)).toEqual(false);
  });

  it('should fire show callback on mount', () => {
    const onShowSpy = vi.fn();

    render(
      <Modal show onShow={onShowSpy}>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    expect(onShowSpy).toBeCalledTimes(1);
  });

  it('should fire show callback on update', () => {
    const onShowSpy = vi.fn();
    const { rerender } = render(
      <Modal onShow={onShowSpy}>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    rerender(
      <Modal show onShow={onShowSpy}>
        <strong>Message</strong>
      </Modal>,
    );

    expect(onShowSpy).toBeCalledTimes(1);
  });

  it('should accept role on the Modal', () => {
    render(
      <Modal role="alertdialog" show>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    expect(screen.getByRole('alertdialog')).toBeTruthy();
  });

  it('should accept the `aria-describedby` property on the Modal', () => {
    render(
      <Modal aria-describedby="modal-description" show>
        <strong id="modal-description">Message</strong>
      </Modal>,
      { container: attachTo },
    );

    expect(getDialog().getAttribute('aria-describedby')).toEqual(
      'modal-description',
    );
  });

  it('should not render in a portal when `portal` is false', () => {
    render(
      <div data-testid="container">
        <Modal show portal={false}>
          <strong>Message</strong>
        </Modal>
      </div>,
    );

    expect(
      screen.getByTestId('container').contains(screen.getByRole('dialog')),
    ).toBeTruthy();
  });

  it('should render the dialog when mountDialogOnEnter and mountDialogOnEnter are false when not shown', () => {
    render(
      <Modal mountDialogOnEnter={false} unmountDialogOnExit={false}>
        <strong>Message</strong>
      </Modal>,
      { container: attachTo },
    );

    expect(screen.getByText('Message')).toBeTruthy();
  });

  describe('with an Overlay', () => {
    function ModalWithOverlay({ onHide, onOverlayHide, ...overlayProps }: any) {
      const [target, setTarget] = React.useState<HTMLElement | null>(null);
      const [show, setShow] = React.useState(false);

      return (
        <Modal show onHide={onHide}>
          <div>
            <button type="button" ref={setTarget} onClick={() => setShow(true)}>
              open
            </button>
            <Overlay
              rootClose
              {...overlayProps}
              show={show}
              target={target}
              onHide={() => {
                onOverlayHide();
                setShow(false);
              }}
            >
              {(props) => (
                <div {...props} data-testid="overlay">
                  overlay
                </div>
              )}
            </Overlay>
          </div>
        </Modal>
      );
    }

    it('should only close the overlay when it was opened from the modal', async () => {
      const onHide = vi.fn();
      const onOverlayHide = vi.fn();
      render(
        <ModalWithOverlay onHide={onHide} onOverlayHide={onOverlayHide} />,
      );

      fireEvent.click(screen.getByText('open'));
      await screen.findByTestId('overlay');

      await userEvent.keyboard('{Escape}');

      expect(onOverlayHide).toHaveBeenCalledTimes(1);
      expect(onHide).not.toHaveBeenCalled();
      await waitFor(() => expect(screen.queryByTestId('overlay')).toBeNull());

      await userEvent.keyboard('{Escape}');

      expect(onOverlayHide).toHaveBeenCalledTimes(1);
      expect(onHide).toHaveBeenCalledTimes(1);
    });

    it('should close the modal when the overlay does not close on escape', async () => {
      const onHide = vi.fn();
      const onOverlayHide = vi.fn();
      render(
        <ModalWithOverlay
          onHide={onHide}
          onOverlayHide={onOverlayHide}
          rootClose={false}
        />,
      );

      fireEvent.click(screen.getByText('open'));
      await screen.findByTestId('overlay');

      await userEvent.keyboard('{Escape}');

      expect(onOverlayHide).not.toHaveBeenCalled();
      expect(onHide).toHaveBeenCalledTimes(1);
    });

    it('should close the modal when the overlay was opened before it', async () => {
      const onHide = vi.fn();
      const target = attachTo;

      function App({ showModal }: { showModal: boolean }) {
        return (
          <>
            <Overlay show rootClose target={target} onHide={() => {}}>
              {(props) => (
                <div {...props} data-testid="overlay">
                  overlay
                </div>
              )}
            </Overlay>
            <Modal show={showModal} onHide={onHide}>
              <strong>Message</strong>
            </Modal>
          </>
        );
      }

      const { rerender } = render(<App showModal={false} />);
      await screen.findByTestId('overlay');
      rerender(<App showModal />);

      await userEvent.keyboard('{Escape}');

      expect(onHide).toHaveBeenCalledTimes(1);
    });
  });

  describe('Focused state', () => {
    let focusableContainer: HTMLElement;

    beforeEach(() => {
      focusableContainer = document.createElement('div');
      focusableContainer.tabIndex = 0;
      focusableContainer.className = 'focus-container';
      document.body.appendChild(focusableContainer);
      focusableContainer.focus();
    });

    afterEach(() => {
      document.body.removeChild(focusableContainer);
    });

    it('should focus on the Modal when it is opened', () => {
      expect(document.activeElement).toEqual(focusableContainer);

      const result = render(
        <Modal show className="modal">
          <strong>Message</strong>
        </Modal>,
        { container: focusableContainer },
      );

      expect(document.activeElement!.classList.contains('modal')).toBe(true);

      result.rerender(
        <Modal show={false} className="modal">
          <strong>Message</strong>
        </Modal>,
      );

      expect(document.activeElement).toEqual(focusableContainer);
    });

    it('should not focus on the Modal when autoFocus is false', () => {
      render(
        <Modal show autoFocus={false}>
          <strong>Message</strong>
        </Modal>,
        { container: focusableContainer },
      );

      expect(document.activeElement).toEqual(focusableContainer);
    });

    it('should not focus Modal when child has focus', () => {
      expect(document.activeElement).toEqual(focusableContainer);

      render(
        <Modal show className="modal">
          <div>
            <input autoFocus />
          </div>
        </Modal>,
        { container: focusableContainer },
      );

      const input = document.getElementsByTagName('input')[0];

      expect(document.activeElement).toEqual(input);
    });

    it('should return focus to the modal', async () => {
      expect(document.activeElement).toEqual(focusableContainer);

      render(
        <Modal show className="modal">
          <div>
            <input type="text" autoFocus />
          </div>
        </Modal>,
        { container: focusableContainer },
      );

      focusableContainer.focus();

      const input = document.getElementsByTagName('input')[0];

      await waitFor(() => {
        expect(document.activeElement).toEqual(input);
      });
    });
  });
});
