'use client';

import { Stack } from '../../layout/Stack/Stack';
import { Text } from '../../layout/Text/Text';
import { Modal } from './Modal';
import { ModalDialogContent } from './ModalDialogContent';

import styles from './RateLimitModal.module.scss';

export type RateLimitModalLabels = {
  title: string;
  body: string;
  closeAriaLabel: string;
};

export type RateLimitModalProps = {
  open: boolean;
  onClose: () => void;
  labels: RateLimitModalLabels;
};

/**
 * Standardized modal shown when an action is rate-limited (429). Displays how long
 * until the user can try again. Content has consistent padding; backdrop is opaque for readability.
 */
export function RateLimitModal({ open, onClose, labels }: RateLimitModalProps) {
  if (!open) return null;

  return (
    <Modal withBackdrop backdropOpaque onClose={onClose} closeAriaLabel={labels.closeAriaLabel}>
      <ModalDialogContent>
        <Stack>
          <h2 className={styles.title}>{labels.title}</h2>
          <Text>{labels.body}</Text>
        </Stack>
      </ModalDialogContent>
    </Modal>
  );
}
