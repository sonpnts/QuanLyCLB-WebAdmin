// Type Imports
import type { ThemeColor } from '@core/types'

// Payment type: 0=Tuition, 1=ExamFee, 2=Registration, 3=Other, 4=FacilityFee, 5=CodeChangeFee, 6=ProductPurchase
export type PaymentType = 0 | 1 | 2 | 3 | 4 | 5 | 6

// Payment method: 0=Cash, 1=BankTransfer, 2=Card
export type PaymentMethod = 0 | 1 | 2

export type PaymentRecordType = {
  id: string
  studentId: string | null
  studentName?: string
  classId?: string
  className?: string
  productId?: string
  productName?: string
  productVariantId?: string
  productVariantLabel?: string
  examRegistrationId?: string
  type: PaymentType
  amount: number
  originalAmount?: number
  discountAmount?: number
  discountReason?: string
  paymentDate: string
  method: PaymentMethod
  forMonth?: number
  forYear?: number
  description?: string
  transferProofImageUrl?: string
  transactionRef?: string
  receiptNumber?: string
  collectedByUserId?: string
  collectedByUserName?: string
  createdByUserId?: string
  createdByUserName?: string
  updatedByUserId?: string
  updatedByUserName?: string
  isActive?: boolean
  createdAt?: string
  updatedAt?: string
  hasManualDiscount?: boolean
  hasApprovedDiscount?: boolean
  hasComboDiscount?: boolean
  discountScope?: 'manual' | 'approved' | 'combo' | 'mixed' | 'all' | 'unknown' | string
  invoiceTotalAmount?: number
  invoiceDiscountAmount?: number
  invoiceFinalAmount?: number
  invoiceDiscountReason?: string
  invoiceManualDiscountAmount?: number
}

export type MonthlyReceiptZnsStatus = {
  forMonth: number
  forYear: number
  monthLabel: string
  hasLog: boolean
  isSent: boolean
  status: number
  errorMessage?: string | null
  messageId?: string | null
  sentAt?: string | null
  logId?: string | null
  canRetry: boolean
}

export type ReceiptZnsStatusType = {
  receiptNumber: string
  notificationType: string
  hasLog: boolean
  isSent: boolean
  status: number
  errorMessage?: string | null
  canRetry: boolean
  hasTuition?: boolean
  hasZaloUserId?: boolean
  monthlyStatuses: MonthlyReceiptZnsStatus[]
}

export type DiscountedReceiptPagedResultType = {
  totalRecords: number
  records: PaymentRecordType[]
}

export type ReceiptListItemType = {
  receiptNumber: string
  studentId: string | null
  studentName: string
  paymentDate: string
  method: PaymentMethod
  types: number[]
  periods: string[]
  totalAmount: number
  collectedByUserName: string
  classNames: string[]
  transferProofImageUrl?: string | null
  itemCount: number
}

export type ReceiptListPagedResultType = {
  totalRecords: number
  records: ReceiptListItemType[]
}

export type CollectedPaymentSummaryType = {
  receiptCount: number
  totalTuition: number
  totalExamFees: number
  totalOtherFees: number
  grandTotal: number
}

export type PaymentSummaryType = {
  classId: string
  className?: string
  totalAmount: number
  totalPayments: number
  fromDate: string
  toDate: string
}

export type MonthlyReportType = {
  year: number
  month: number
  totalRevenue: number
  totalTuition: number
  totalExamFees: number
  totalRegistrationFees: number
  paymentCount: number
}

export const PaymentTypeColors: { [key: number]: ThemeColor } = {
  0: 'primary',
  1: 'info',
  2: 'success',
  3: 'secondary',
  4: 'warning',
  5: 'info',
  6: 'success'
}

export const paymentTypeLabels: { [key: number]: string } = {
  0: 'Học phí',
  1: 'Lệ phí thi',
  2: 'Phí đăng ký',
  3: 'Sản phẩm',
  4: 'Phí CSVC',
  5: 'Phí chuyển mã / import',
  6: 'Khác'
}

export const paymentMethodLabels: { [key: number]: string } = {
  0: 'Tiền mặt',
  1: 'Chuyển khoản',
  2: 'Khác'
}
