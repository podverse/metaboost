'use client';

import { LoadingSpinner } from '../../feedback/LoadingSpinner/index';
import { Modal } from './Modal';

export type NavigationLoadingOverlayProps = {
  ariaLabel: string;
};

/**
 * Full-window transparent overlay with an extra-large centered loading spinner.
 * Use with NavigationProvider to show while client-side navigation is in progress.
 * Non-blocking: pointer-events none so the user can still interact with the page.
 */
export function NavigationLoadingOverlay({ ariaLabel }: NavigationLoadingOverlayProps) {
  return (
    <Modal withBackdrop={false} clickThrough contentTransparent>
      <LoadingSpinner size="xl" ariaLabel={ariaLabel} />
    </Modal>
  );
}
