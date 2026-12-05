'use client';

import { useEffect, useId, useState } from 'react';

import { Button } from '../../form/Button/Button';
import { Input } from '../../form/Input/Input';
import { Modal } from '../../modal/Modal/Modal';
import { ModalDialogContent } from '../../modal/Modal/ModalDialogContent';

import styles from './Pagination.module.scss';

export type GoToPageModalLabels = {
  title: string;
  pageLabel: string;
  submitLabel: string;
  closeLabel: string;
  closeAriaLabel: string;
  pagesRange: (totalPages: number) => string;
  pagesRangeSingle: string;
  pageBetween: (totalPages: number) => string;
  placeholder: (max: number) => string;
};

export type GoToPageModalProps = {
  open: boolean;
  totalPages: number;
  currentPage: number;
  onGo: (page: number) => void;
  onClose: () => void;
  labels: GoToPageModalLabels;
};

export function GoToPageModal({
  open,
  totalPages,
  currentPage,
  onGo,
  onClose,
  labels,
}: GoToPageModalProps) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();

  useEffect(() => {
    if (open) {
      setValue(String(currentPage));
    }
  }, [open, currentPage]);

  if (!open) {
    return null;
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const num = Number.parseInt(value.trim(), 10);
    if (Number.isNaN(num) || num < 1 || num > totalPages) {
      setError(labels.pageBetween(totalPages));
      return;
    }
    onGo(num);
    onClose();
    setValue('');
  };

  const handleClose = () => {
    setError(null);
    setValue('');
    onClose();
  };

  const rangeDisplay = totalPages > 0 ? labels.pagesRange(totalPages) : labels.pagesRangeSingle;

  const placeholder = labels.placeholder(totalPages);

  return (
    <Modal withBackdrop onClose={handleClose} closeAriaLabel={labels.closeAriaLabel}>
      <ModalDialogContent minWidth="form">
        <h2 className={styles.goToPageTitle} id={inputId + '-title'}>
          {labels.title}
        </h2>
        <form onSubmit={handleSubmit} aria-labelledby={inputId + '-title'}>
          <Input
            id={inputId}
            type="number"
            min={1}
            max={totalPages}
            value={value}
            onChange={setValue}
            label={labels.pageLabel}
            error={error}
            placeholder={placeholder}
            aria-describedby={inputId + '-range'}
          />
          <p id={inputId + '-range'} className={styles.goToPageRange}>
            {rangeDisplay}
          </p>
          <div className={styles.goToPageActions}>
            <Button type="submit" variant="primary">
              {labels.submitLabel}
            </Button>
            <Button type="button" onClick={handleClose}>
              {labels.closeLabel}
            </Button>
          </div>
        </form>
      </ModalDialogContent>
    </Modal>
  );
}
