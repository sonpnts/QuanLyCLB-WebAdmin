'use client'

import { useEffect, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'

import { toast } from 'react-toastify'

import invoiceCancellationService from '@/services/invoiceCancellationService'
import type { InvoiceCancellationReceiptStatusType } from '@/types/apps/invoiceCancellationTypes'
import { formatDateTimeVN } from '@/utils/dateTime'

type RequestCancelInvoiceDialogProps = {
  open: boolean
  receiptNumber: string | null
  studentName?: string | null
  amount?: number | null
  onClose: () => void
  onSubmitted?: () => void
}

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount)

const RequestCancelInvoiceDialog = ({
  open,
  receiptNumber,
  studentName,
  amount,
  onClose,
  onSubmitted
}: RequestCancelInvoiceDialogProps) => {
  const [reason, setReason] = useState('')
  const [checking, setChecking] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [receiptStatus, setReceiptStatus] = useState<InvoiceCancellationReceiptStatusType | null>(null)

  useEffect(() => {
    if (!open || !receiptNumber) {
      setReason('')
      setReceiptStatus(null)
      
return
    }

    let active = true

    const loadStatus = async () => {
      setChecking(true)

      try {
        const res = await invoiceCancellationService.getByReceiptNumber(receiptNumber)

        if (!active) return

        if (res.success && res.data) {
          setReceiptStatus(res.data)
        } else {
          setReceiptStatus(null)
        }
      } finally {
        if (active) setChecking(false)
      }
    }

    void loadStatus()

    
return () => {
      active = false
    }
  }, [open, receiptNumber])

  const handleSubmit = async () => {
    if (!receiptNumber) return
    const trimmed = reason.trim()

    if (!trimmed) {
      toast.error('Vui lòng nhập lý do hủy biên lai.')
      
return
    }

    setSubmitting(true)

    try {
      const res = await invoiceCancellationService.create({
        receiptNumber,
        reason: trimmed
      })

      if (!res.success) {
        toast.error(res.message || 'Không thể gửi yêu cầu hủy biên lai.')
        
return
      }

      toast.success(res.message || 'Đã gửi yêu cầu hủy biên lai, đang chờ Admin duyệt.')
      onSubmitted?.()
      onClose()
    } finally {
      setSubmitting(false)
    }
  }

  const isAlreadyInactive = receiptStatus ? !receiptStatus.isInvoiceActive : false
  const hasPendingRequest = receiptStatus?.hasPendingRequest === true
  const canSubmit = !checking && !submitting && !isAlreadyInactive && !hasPendingRequest && reason.trim().length > 0

  return (
    <Dialog open={open} onClose={() => !submitting && onClose()} maxWidth='sm' fullWidth>
      <DialogTitle>Yêu cầu hủy biên lai {receiptNumber ? `- ${receiptNumber}` : ''}</DialogTitle>
      <DialogContent dividers>
        <Box className='flex flex-col gap-3'>
          {(studentName || (amount !== null && amount !== undefined)) && (
            <Box sx={{ p: 2, borderRadius: 1, bgcolor: 'action.hover' }}>
              {studentName && (
                <Typography variant='body2'>
                  <strong>Học viên / Người nộp:</strong> {studentName}
                </Typography>
              )}
              {amount !== null && amount !== undefined && (
                <Typography variant='body2'>
                  <strong>Số tiền biên lai:</strong> {formatCurrency(amount)}
                </Typography>
              )}
            </Box>
          )}

          {checking ? (
            <Box className='flex items-center gap-2 py-2'>
              <CircularProgress size={18} />
              <Typography variant='body2'>Đang kiểm tra trạng thái biên lai...</Typography>
            </Box>
          ) : isAlreadyInactive ? (
            <Alert severity='error'>Biên lai này đã bị hủy trước đó.</Alert>
          ) : hasPendingRequest ? (
            <Alert
              severity='warning'
              action={
                <Button component={Link} href='/apps/invoice/cancel-requests' size='small' color='inherit'>
                  Xem yêu cầu
                </Button>
              }
            >
              Biên lai này đã có yêu cầu hủy đang chờ Admin duyệt
              {receiptStatus?.pendingRequestedByName ? ` (gửi bởi ${receiptStatus.pendingRequestedByName}` : ''}
              {receiptStatus?.pendingRequestedAt ? ` lúc ${formatDateTimeVN(receiptStatus.pendingRequestedAt)})` : receiptStatus?.pendingRequestedByName ? ')' : ''}.
              {receiptStatus?.pendingReason ? ` Lý do: ${receiptStatus.pendingReason}` : ''}
            </Alert>
          ) : (
            <>
              <Alert severity='info'>
                Yêu cầu sẽ được gửi tới quản trị viên để duyệt. Khi được duyệt, biên lai, chi tiết thu, ZNS log, audit log và lượt bán sản phẩm sẽ được chuyển sang trạng thái không hoạt động (active = false) và tự động hoàn tồn kho nếu có sản phẩm.
              </Alert>
              <TextField
                label='Lý do hủy biên lai'
                placeholder='Nhập lý do cụ thể (ví dụ: thu nhầm học viên, nhập sai phương thức thanh toán...)'
                value={reason}
                onChange={e => setReason(e.target.value)}
                multiline
                minRows={3}
                fullWidth
                required
                autoFocus
              />
            </>
          )}
        </Box>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={submitting} variant='outlined' color='secondary'>
          Đóng
        </Button>
        {!isAlreadyInactive && !hasPendingRequest && (
          <Button
            onClick={handleSubmit}
            disabled={!canSubmit}
            variant='contained'
            color='error'
            startIcon={submitting ? <CircularProgress size={16} color='inherit' /> : <i className='ri-file-reduce-line' />}
          >
            {submitting ? 'Đang gửi...' : 'Gửi yêu cầu hủy'}
          </Button>
        )}
      </DialogActions>
    </Dialog>
  )
}

export default RequestCancelInvoiceDialog
