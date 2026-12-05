'use client';

import styles from './Modal.module.scss';

type ModalChromeProps = {
  children: React.ReactNode;
  /** When true, overlay has a dark backdrop; when false, fully transparent. Default false. */
  withBackdrop?: boolean;
  /** When true (and withBackdrop), backdrop is opaque for better readability. Default false. */
  backdropOpaque?: boolean;
  /** When true, overlay and content do not capture pointer events; clicks pass through to the page. Use for non-blocking indicators (e.g. navigation loading spinner). Default false. */
  clickThrough?: boolean;
  /** When true, content area has transparent background (e.g. for centered spinner only). Default false. */
  contentTransparent?: boolean;
  /** Optional className for the overlay. */
  className?: string;
};

export type ModalCloseProps =
  | { onClose?: undefined }
  | {
      /** Close handler. The close button is shown when this and closeAriaLabel are set. */
      onClose: () => void;
      /** Accessible name for the close button. */
      closeAriaLabel: string;
    };

export type ModalProps = ModalChromeProps & ModalCloseProps;

export function modalCloseProps(
  onClose: (() => void) | undefined,
  closeAriaLabel: string
): ModalCloseProps {
  if (onClose === undefined) {
    return {};
  }
  return { onClose, closeAriaLabel };
}

/**
 * Full-window overlay that centers its children. Use for loading overlays, dialogs, or
 * other modal content. Transparent by default; set withBackdrop for a dimmed backdrop.
 * When onClose and closeAriaLabel are set, a close button appears in the upper-right
 * corner of the content.
 */
export function Modal(props: ModalProps) {
  const {
    children,
    withBackdrop = false,
    backdropOpaque = false,
    clickThrough = false,
    contentTransparent = false,
    className = '',
  } = props;

  const close =
    'closeAriaLabel' in props && props.onClose !== undefined
      ? { onClose: props.onClose, closeAriaLabel: props.closeAriaLabel }
      : undefined;

  const overlayClass = [
    styles.overlay,
    withBackdrop
      ? backdropOpaque
        ? styles.overlayBackdropOpaque
        : styles.overlayBackdrop
      : styles.overlayTransparent,
    clickThrough ? styles.overlayClickThrough : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const contentInnerClass = contentTransparent
    ? `${styles.contentInner} ${styles.contentInnerTransparent}`
    : styles.contentInner;

  const handleOverlayClick = (): void => {
    if (close !== undefined) {
      close.onClose();
    }
  };

  const handleContentClick = (event: React.MouseEvent<HTMLDivElement>): void => {
    event.stopPropagation();
  };

  return (
    <div
      className={overlayClass}
      role="presentation"
      onClick={close !== undefined ? handleOverlayClick : undefined}
    >
      <div className={styles.content}>
        <div className={contentInnerClass} onClick={handleContentClick}>
          {close !== undefined && (
            <button
              type="button"
              className={styles.closeButton}
              onClick={close.onClose}
              aria-label={close.closeAriaLabel}
            >
              <i className="fa-solid fa-xmark" aria-hidden />
            </button>
          )}
          {children}
        </div>
      </div>
    </div>
  );
}
