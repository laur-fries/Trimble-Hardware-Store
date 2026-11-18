import {
  isPendingDiscountExpired,
  pendingCountdownBadgeLabel,
  pendingExpirationDays,
} from './pendingDiscountHelpers';
import type { PendingDiscountRequest } from './types';

export type PendingApprovalDisplayStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'expired';

export type PendingApprovalPrimaryAction = 'resubmit' | 'edit' | 'checkout' | 'view';

export interface PendingApprovalRowData {
  requestId: string;
  sourceDaId: string;
  displayStatus: PendingApprovalDisplayStatus;
  submittedAt: string;
  submittedLabel: string;
  expiresInDays: number | null;
  expired: boolean;
  lineCount: number;
  unitCount: number;
  shipTo: string;
  originalTotal: number;
  approvedTotal: number;
  savingsAmount: number;
  reviewerNote?: string;
  statusBadgeLabel: string;
  statusBadgeColor: 'primary' | 'warning' | 'success' | 'danger' | 'secondary';
  canCheckout: boolean;
  primaryAction: PendingApprovalPrimaryAction;
}

export function getPendingDisplayStatus(
  request: PendingDiscountRequest
): PendingApprovalDisplayStatus {
  if (isPendingDiscountExpired(request)) return 'expired';
  if (request.status === 'UNDER_REVIEW') return 'pending';
  if (request.status === 'APPROVED') return 'approved';
  return 'rejected';
}

function formatSubmitted(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });
  } catch {
    return iso;
  }
}

function statusPresentation(
  request: PendingDiscountRequest,
  displayStatus: PendingApprovalDisplayStatus
): { label: string; color: PendingApprovalRowData['statusBadgeColor'] } {
  if (displayStatus === 'expired') {
    return { label: 'Expired', color: 'secondary' };
  }
  const countdown = pendingCountdownBadgeLabel(request);
  if (countdown) {
    if (displayStatus === 'approved') return { label: 'Approved', color: 'success' };
    if (displayStatus === 'rejected') return { label: 'Rejected', color: 'danger' };
    return { label: countdown, color: 'danger' };
  }
  switch (displayStatus) {
    case 'pending':
      return { label: 'Pending review', color: 'primary' };
    case 'approved':
      return { label: 'Approved', color: 'success' };
    case 'rejected':
      return { label: 'Rejected', color: 'danger' };
    default:
      return { label: 'Expired', color: 'secondary' };
  }
}

export type PendingStatusTone = 'pending' | 'approved' | 'urgent' | 'warning' | 'expired';

const STATUS_TONES: Record<PendingApprovalRowData['statusBadgeColor'], PendingStatusTone> = {
  primary: 'pending',
  success: 'approved',
  danger: 'urgent',
  warning: 'warning',
  secondary: 'expired',
};

/** Outlined pill tone shared by the desktop table and mobile cards. */
export function pendingStatusTone(
  color: PendingApprovalRowData['statusBadgeColor']
): PendingStatusTone {
  return STATUS_TONES[color];
}

export function resolvePendingPrimaryAction(
  request: PendingDiscountRequest,
  expired: boolean,
  canCheckout: boolean
): PendingApprovalPrimaryAction {
  if (expired) return 'resubmit';
  if (request.status === 'REJECTED') return 'edit';
  if (canCheckout) return 'checkout';
  return 'view';
}

export function toPendingApprovalRowData(
  request: PendingDiscountRequest
): PendingApprovalRowData {
  const expired = isPendingDiscountExpired(request);
  const displayStatus = getPendingDisplayStatus(request);
  const canCheckout =
    request.status === 'APPROVED' && !expired && request.items.length > 0;
  const unitCount = request.items.reduce((sum, item) => sum + item.quantity, 0);
  const status = statusPresentation(request, displayStatus);
  const reviewerNote =
    request.rejectionReason?.trim() ||
    request.counterOfferLabel?.trim() ||
    undefined;

  return {
    requestId: request.requestId,
    sourceDaId: request.sourceDaId,
    displayStatus,
    submittedAt: request.requestedDate,
    submittedLabel: formatSubmitted(request.requestedDate),
    expiresInDays: pendingExpirationDays(request),
    expired,
    lineCount: request.items.length,
    unitCount,
    shipTo: request.shipTo,
    originalTotal: request.originalTotal,
    approvedTotal: request.requestedTotal,
    savingsAmount: request.savingsAmount,
    reviewerNote,
    statusBadgeLabel: status.label,
    statusBadgeColor: status.color,
    canCheckout,
    primaryAction: resolvePendingPrimaryAction(request, expired, canCheckout),
  };
}
