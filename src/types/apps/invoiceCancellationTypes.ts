export type InvoiceCancellationRequestStatus = 0 | 1 | 2 | 3

export type InvoiceCancellationRequestType = {
  id: string
  invoiceId: string
  invoiceNumber: string
  studentId: string | null
  studentOrBuyerName: string
  className?: string | null
  invoiceFinalAmount: number
  paymentDate?: string | null
  method?: number | null
  collectedByUserId?: string | null
  collectedByUserName?: string | null
  hasProducts: boolean
  isInvoiceActive: boolean
  hasSubsequentCashHandover: boolean
  reason: string
  status: InvoiceCancellationRequestStatus | string
  requestedByUserId: string
  requestedByUserName: string
  requestedAt: string
  reviewedByUserId?: string | null
  reviewedByUserName?: string | null
  reviewedAt?: string | null
  reviewNote?: string | null
  createdAt: string
  updatedAt?: string | null
}

export type InvoiceCancellationReceiptStatusType = {
  receiptNumber: string
  invoiceId: string
  isInvoiceActive: boolean
  hasPendingRequest: boolean
  pendingRequestId?: string | null
  pendingReason?: string | null
  pendingRequestedByName?: string | null
  pendingRequestedAt?: string | null
  canRequestCancel: boolean
}

export const normalizeCancellationStatus = (status: InvoiceCancellationRequestStatus | string): InvoiceCancellationRequestStatus => {
  if (typeof status === 'number') {
    return status as InvoiceCancellationRequestStatus
  }

  const normalized = String(status).trim().toLowerCase()

  if (normalized === '1' || normalized === 'approved') return 1
  if (normalized === '2' || normalized === 'rejected') return 2
  if (normalized === '3' || normalized === 'cancelled') return 3

  return 0
}

export const cancellationStatusMeta: Record<
  InvoiceCancellationRequestStatus,
  { label: string; color: 'warning' | 'success' | 'error' | 'secondary' }
> = {
  0: { label: 'Chờ duyệt', color: 'warning' },
  1: { label: 'Đã duyệt', color: 'success' },
  2: { label: 'Từ chối', color: 'error' },
  3: { label: 'Đã hủy yêu cầu', color: 'secondary' }
}
