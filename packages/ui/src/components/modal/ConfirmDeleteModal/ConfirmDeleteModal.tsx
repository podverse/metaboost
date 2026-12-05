'use client';

import { Button } from '../../form/Button/index';
import { Modal, modalCloseProps } from '../Modal/index';
import { ModalDialogContent } from '../Modal/ModalDialogContent';

export type ConfirmDeleteModalLabels = {
  message: string;
  cancel: string;
  delete: string;
  closeAriaLabel: string;
};

export type ConfirmDeleteModalProps = {
  open: boolean;
  labels: ConfirmDeleteModalLabels;
  onConfirm: () => void;
  onCancel: () => void;
  confirmLoading?: boolean;
};

export function ConfirmDeleteModal({
  open,
  labels,
  onConfirm,
  onCancel,
  confirmLoading = false,
}: ConfirmDeleteModalProps) {
  if (!open) {
    return null;
  }

  return (
    <Modal
      withBackdrop
      backdropOpaque
      {...modalCloseProps(confirmLoading ? undefined : onCancel, labels.closeAriaLabel)}
    >
      <ModalDialogContent
        actions={
          <>
            <Button type="button" variant="secondary" onClick={onCancel} disabled={confirmLoading}>
              {labels.cancel}
            </Button>
            <Button
              type="button"
              variant="danger"
              onClick={onConfirm}
              disabled={confirmLoading}
              loading={confirmLoading}
            >
              {labels.delete}
            </Button>
          </>
        }
      >
        <p>{labels.message}</p>
      </ModalDialogContent>
    </Modal>
  );
}
