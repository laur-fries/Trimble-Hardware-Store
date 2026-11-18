import { useEffect, useState } from 'react';
import {
  ModusWcButton,
  ModusWcModal,
  ModusWcTextInput,
  ModusWcTextarea,
  ModusWcTypography,
} from '@trimble-oss/moduswebcomponents-react';
import { readInputString } from '../../utils/modusFormEvents';

export const TRANSACTION_ISSUE_MODAL_ID = 'transaction-issue-modal';

const dialog = () =>
  document.getElementById(TRANSACTION_ISSUE_MODAL_ID) as HTMLDialogElement | null;

export const openTransactionIssueModal = () => dialog()?.showModal();
export const closeTransactionIssueModal = () => dialog()?.close();

type TransactionIssueModalProps = {
  salesOrderNumber: string;
  dealerPoNumber?: string;
  /** Bumped by the parent each time the dialog is opened so the form resets. */
  openGeneration?: number;
  onSubmit?: (payload: {
    salesOrderNumber: string;
    dealerPoNumber?: string;
    summary: string;
  }) => void;
};

export default function TransactionIssueModal({
  salesOrderNumber,
  dealerPoNumber = '',
  openGeneration = 0,
  onSubmit,
}: TransactionIssueModalProps) {
  const [summary, setSummary] = useState('');
  const canSubmit = summary.trim().length > 0;

  useEffect(() => {
    setSummary('');
  }, [salesOrderNumber, dealerPoNumber, openGeneration]);

  useEffect(() => {
    const el = dialog();
    if (!el) return;
    const onClose = () => setSummary('');
    el.addEventListener('close', onClose);
    return () => el.removeEventListener('close', onClose);
  }, []);

  const handleSubmit = () => {
    if (!canSubmit) return;
    const trimmed = summary.trim();
    onSubmit?.({
      salesOrderNumber,
      dealerPoNumber: dealerPoNumber || undefined,
      summary: trimmed,
    });
    setSummary('');
    closeTransactionIssueModal();
  };

  return (
    <ModusWcModal
      modalId={TRANSACTION_ISSUE_MODAL_ID}
      backdrop="default"
      position="center"
      showClose
      customClass="transaction-issue-modal"
      aria-label="Report issue"
    >
      <div slot="header">
        <ModusWcTypography
          hierarchy="h2"
          size="lg"
          weight="semibold"
          label="Report issue"
        />
      </div>

      <div slot="content" className="transaction-issue-modal__body flex flex-col gap-3">
        <ModusWcTextInput
          size="sm"
          label="Order number"
          value={salesOrderNumber}
          disabled
          aria-label="Order number"
        />
        <ModusWcTextInput
          size="sm"
          label="Dealer PO number"
          value={dealerPoNumber}
          disabled
          aria-label="Dealer PO number"
        />
        <ModusWcTextarea
          key={`issue-summary-${salesOrderNumber}-${openGeneration}`}
          size="sm"
          label="Issue summary"
          required
          rows={4}
          value={summary}
          placeholder="Describe what went wrong with this order"
          aria-label="Issue summary"
          onInputChange={(e: CustomEvent) => setSummary(readInputString(e))}
        />
      </div>

      <div slot="footer" className="flex w-full justify-end gap-2">
        <ModusWcButton
          color="tertiary"
          variant="outlined"
          size="sm"
          onButtonClick={closeTransactionIssueModal}
        >
          Cancel
        </ModusWcButton>
        <ModusWcButton
          color="primary"
          variant="filled"
          size="sm"
          disabled={!canSubmit}
          onButtonClick={handleSubmit}
        >
          Submit request
        </ModusWcButton>
      </div>
    </ModusWcModal>
  );
}
