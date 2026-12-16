'use client'

import { useEffect, useRef, useState } from 'react'

import { toast } from 'react-toastify'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'

import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import invoiceCancellationService from '@/services/invoiceCancellationService'
import type { InvoiceCancellationReceiptStatusType } from '@/types/apps/invoiceCancellationTypes'
import type { PaymentRecordType, ReceiptZnsStatusType } from '@/types/apps/paymentTypes'
import { apiClient } from '@/utils/apiClient'
import RequestCancelInvoiceDialog from '@/views/apps/invoice/shared/RequestCancelInvoiceDialog'
import {
  ReceiptZnsRetryButton,
  ReceiptZnsStatusSection,
  shouldStopReceiptZnsPolling
} from '@/views/apps/invoice/shared/ReceiptZnsStatusSection'

import PreviewCard from './PreviewCard'

type ReceiptPreviewDialogProps = {
  open: boolean
  receiptNumber: string | null
  onClose: () => void
}

const ReceiptPreviewDialog = ({ open, receiptNumber, onClose }: ReceiptPreviewDialogProps) => {
  const previewMaxWidth = 1000
  const [items, setItems] = useState<PaymentRecordType[]>([])
  const [loading, setLoading] = useState(false)
  const [printing, setPrinting] = useState(false)
  const [znsStatus, setZnsStatus] = useState<ReceiptZnsStatusType | null>(null)
  const [znsLoading, setZnsLoading] = useState(false)
  const [znsRetrying, setZnsRetrying] = useState(false)
  const [cancelStatus, setCancelStatus] = useState<InvoiceCancellationReceiptStatusType | null>(null)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

  const currentReceiptNumberRef = useRef<string | null>(null)

  currentReceiptNumberRef.current = receiptNumber

  const fetchReceipt = async (currentReceiptNumber: string) => {
    if (currentReceiptNumber !== currentReceiptNumberRef.current) return

    setLoading(true)

    try {
      const response = await apiClient.get<any>(API_ENDPOINTS.payments.byReceipt(currentReceiptNumber))

      if (currentReceiptNumber !== currentReceiptNumberRef.current) return

      if (response.data?.isSuccess) {
        setItems(Array.isArray(response.data.data) ? response.data.data : [])
      } else {
        setItems([])
        toast.error(response.data?.message || 'Không thể tải biên lai.')
      }
    } catch {
      if (currentReceiptNumber !== currentReceiptNumberRef.current) return
      setItems([])
      toast.error('Lỗi khi tải biên lai.')
    } finally {
      if (currentReceiptNumber === currentReceiptNumberRef.current) {
        setLoading(false)
      }
    }
  }

  const fetchReceiptZnsStatus = async (currentReceiptNumber: string, retryIfMissing = false) => {
    if (currentReceiptNumber !== currentReceiptNumberRef.current) return

    setZnsLoading(true)

    try {
      let latestStatus: ReceiptZnsStatusType | null = null
      const totalAttempts = retryIfMissing ? 4 : 1

      for (let attempt = 0; attempt < totalAttempts; attempt++) {
        if (currentReceiptNumber !== currentReceiptNumberRef.current) return

        const response = await apiClient.get<any>(API_ENDPOINTS.payments.receiptZnsStatus(currentReceiptNumber))

        if (currentReceiptNumber !== currentReceiptNumberRef.current) return

        if (response.data?.isSuccess) {
          latestStatus = response.data.data as ReceiptZnsStatusType
          setZnsStatus(latestStatus)

          if (shouldStopReceiptZnsPolling(latestStatus) || !retryIfMissing) {
            return
          }
        } else {
          latestStatus = null
          setZnsStatus(null)
        }

        if (retryIfMissing && attempt < totalAttempts - 1) {
          await new Promise(resolve => window.setTimeout(resolve, 1200))
        }
      }

      if (currentReceiptNumber !== currentReceiptNumberRef.current) return

      if (!latestStatus) {
        setZnsStatus(null)
      }
    } catch {
      if (currentReceiptNumber !== currentReceiptNumberRef.current) return
      setZnsStatus(null)
    } finally {
      if (currentReceiptNumber === currentReceiptNumberRef.current) {
        setZnsLoading(false)
      }
    }
  }

  const fetchCancelStatus = async (currentReceiptNumber: string) => {
    if (currentReceiptNumber !== currentReceiptNumberRef.current) return

    const res = await invoiceCancellationService.getByReceiptNumber(currentReceiptNumber)

    if (currentReceiptNumber !== currentReceiptNumberRef.current) return

    setCancelStatus(res.success && res.data ? res.data : null)
  }

  useEffect(() => {
    if (!open || !receiptNumber) {
      setItems([])
      setZnsStatus(null)
      setCancelStatus(null)
      setCancelDialogOpen(false)
      
return
    }

    void fetchReceipt(receiptNumber)
    void fetchReceiptZnsStatus(receiptNumber, true)
    void fetchCancelStatus(receiptNumber)
  }, [open, receiptNumber])

  const handleRetryZns = async () => {
    if (!receiptNumber || !znsStatus?.canRetry) return

    try {
      setZnsRetrying(true)

      const response = await apiClient.post<any>(API_ENDPOINTS.payments.receiptZnsRetry(receiptNumber))

      if (response.data?.isSuccess) {
        await fetchReceiptZnsStatus(receiptNumber, true)
        toast.success(response.data.message || 'Đã gửi lại thông báo Zalo.')
        
return
      }

      toast.error(response.data?.message || 'Không thể gửi lại thông báo Zalo.')
    } catch {
      toast.error('Lỗi khi gửi lại thông báo Zalo.')
    } finally {
      setZnsRetrying(false)
    }
  }

  const handlePrint = async () => {
    if (!receiptNumber) return

    try {
      setPrinting(true)

      const response = await apiClient.get(API_ENDPOINTS.print.receipt(receiptNumber), {
        responseType: 'blob'
      })

      if (response.status >= 400 || response.data?.isSuccess === false) {
        const msg = response.data?.message || 'Không thể tải biên lai để in.'

        toast.error(msg)
        
return
      }

      const contentType = response.headers?.['content-type'] || ''

      if (!contentType.includes('application/pdf')) {
        const text = typeof response.data === 'string' ? response.data : await (response.data as Blob).text()

        try {
          const parsed = JSON.parse(text)

          toast.error(parsed?.message || 'Lỗi server khi tạo PDF.')
        } catch {
          toast.error('Phản hồi không hợp lệ từ server.')
        }

        
return
      }

      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)

      window.open(url, '_blank')

      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch {
      toast.error('Không thể tải biên lai để in.')
    } finally {
      setPrinting(false)
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth={false}
      PaperProps={{
        sx: {
          width: '100%',
          maxWidth: `${previewMaxWidth + 40}px`,
          mx: { xs: 1.5, sm: 3 }
        }
      }}
    >
      <DialogTitle>
        <Typography variant='h6'>Xem biên lai {receiptNumber ? `- ${receiptNumber}` : ''}</Typography>
      </DialogTitle>
      <DialogContent dividers>
        <Box display='flex' flexDirection='column' gap={3} alignItems='center'>
          <Box
            display='flex'
            alignItems='center'
            justifyContent='center'
            gap={2}
            flexWrap='wrap'
            sx={{ width: '100%', maxWidth: `${previewMaxWidth}px` }}
          >
            <Typography variant='body2' color='text.secondary'>
              Trạng thái Zalo:
            </Typography>
            <ReceiptZnsStatusSection znsStatus={znsStatus} znsLoading={znsLoading} compact />
          </Box>

          <Box sx={{ width: '100%', maxWidth: `${previewMaxWidth}px`, mx: 'auto' }}>
            <PreviewCard items={items} receiptNumber={receiptNumber || ''} loading={loading} />
          </Box>
        </Box>
      </DialogContent>
      <DialogActions
        sx={{
          px: { xs: 2, sm: 3 },
          pb: { xs: 2, sm: 3 },
          pt: 1
        }}
      >
        <Box
          sx={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 1.5,
            flexWrap: 'wrap'
          }}
        >
          <Box display='flex' alignItems='center' gap={1} flexWrap='wrap'>
            {items.length > 0 && (items.every(x => x.isActive === false) || cancelStatus?.isInvoiceActive === false) ? (
              <Chip size='small' color='error' label='Biên lai đã bị hủy' />
            ) : cancelStatus?.hasPendingRequest ? (
              <Chip size='small' color='warning' label='Đang chờ duyệt hủy biên lai' />
            ) : null}
          </Box>

          <Box display='flex' alignItems='center' gap={1.5} flexWrap='wrap'>
            {items.length > 0 &&
              !items.every(x => x.isActive === false) &&
              cancelStatus?.isInvoiceActive !== false &&
              !cancelStatus?.hasPendingRequest && (
                <Button
                  variant='outlined'
                  color='error'
                  startIcon={<i className='ri-file-reduce-line' />}
                  onClick={() => setCancelDialogOpen(true)}
                  disabled={loading}
                  sx={{ minHeight: 40 }}
                >
                  Yêu cầu hủy biên lai
                </Button>
              )}
            <ReceiptZnsRetryButton
              znsStatus={znsStatus}
              znsLoading={znsLoading}
              znsRetrying={znsRetrying}
              disabled={loading || items.length === 0 || items.every(x => x.isActive === false) || cancelStatus?.isInvoiceActive === false}
              onRetry={handleRetryZns}
            />
            <Button
              variant='contained'
              startIcon={printing ? <CircularProgress size={16} color='inherit' /> : <i className='ri-printer-line' />}
              onClick={handlePrint}
              disabled={printing || loading || items.length === 0}
              sx={{ minHeight: 40 }}
            >
              {printing ? 'Đang tải...' : 'In biên lai'}
            </Button>
            <Button
              variant='outlined'
              startIcon={<i className='ri-close-line' />}
              onClick={onClose}
              sx={{ minHeight: 40 }}
            >
              Đóng
            </Button>
          </Box>
        </Box>
      </DialogActions>

      <RequestCancelInvoiceDialog
        open={cancelDialogOpen}
        receiptNumber={receiptNumber}
        studentName={items[0]?.studentName}
        amount={items[0]?.invoiceFinalAmount ?? items.reduce((sum, x) => sum + x.amount, 0)}
        onClose={() => setCancelDialogOpen(false)}
        onSubmitted={() => {
          if (receiptNumber) void fetchCancelStatus(receiptNumber)
        }}
      />
    </Dialog>
  )
}

export default ReceiptPreviewDialog
