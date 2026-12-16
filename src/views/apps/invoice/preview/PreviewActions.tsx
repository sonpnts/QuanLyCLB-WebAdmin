'use client'

import { useEffect, useState } from 'react'

import { useRouter } from 'next/navigation'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'

import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import { apiClient } from '@/utils/apiClient'
import invoiceCancellationService from '@/services/invoiceCancellationService'
import type { InvoiceCancellationReceiptStatusType } from '@/types/apps/invoiceCancellationTypes'
import type { PaymentRecordType, ReceiptZnsStatusType } from '@/types/apps/paymentTypes'
import { useNotification } from '@/contexts/notificationContext'
import RequestCancelInvoiceDialog from '@/views/apps/invoice/shared/RequestCancelInvoiceDialog'
import {
  ReceiptZnsRetryButton,
  ReceiptZnsStatusSection
} from '@/views/apps/invoice/shared/ReceiptZnsStatusSection'

type Props = {
  receiptNumber: string
  items?: PaymentRecordType[]
  znsStatus: ReceiptZnsStatusType | null
  znsLoading: boolean
  znsRetrying: boolean
  onRetryZns: () => void
}

const PreviewActions = ({ receiptNumber, items = [], znsStatus, znsLoading, znsRetrying, onRetryZns }: Props) => {
  const router = useRouter()
  const { showNotification } = useNotification()
  const [printing, setPrinting] = useState(false)
  const [cancelStatus, setCancelStatus] = useState<InvoiceCancellationReceiptStatusType | null>(null)
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)

  const fetchCancelStatus = async (currentReceiptNumber: string) => {
    const res = await invoiceCancellationService.getByReceiptNumber(currentReceiptNumber)

    setCancelStatus(res.success && res.data ? res.data : null)
  }

  useEffect(() => {
    if (!receiptNumber) {
      setCancelStatus(null)
      
return
    }

    void fetchCancelStatus(receiptNumber)
  }, [receiptNumber])

  const handlePrint = async () => {
    if (!receiptNumber) return

    try {
      setPrinting(true)

      const response = await apiClient.get(API_ENDPOINTS.print.receipt(receiptNumber), {
        responseType: 'blob'
      })

      if (response.status >= 400 || response.data?.isSuccess === false) {
        const msg = response.data?.message || 'Không thể tải biên lai để in.'

        showNotification(msg, 'error')
        
return
      }

      const contentType = response.headers?.['content-type'] || ''

      if (!contentType.includes('application/pdf')) {
        const text = typeof response.data === 'string' ? response.data : await (response.data as Blob).text()

        try {
          const parsed = JSON.parse(text)

          showNotification(parsed?.message || 'Lỗi server khi tạo PDF.', 'error')
        } catch {
          showNotification('Phản hồi không hợp lệ từ server.', 'error')
        }

        
return
      }

      const blob = new Blob([response.data], { type: 'application/pdf' })
      const url = URL.createObjectURL(blob)

      window.open(url, '_blank')

      setTimeout(() => URL.revokeObjectURL(url), 30000)
    } catch {
      showNotification('Không thể tải biên lai để in. Vui lòng thử lại.', 'error')
    } finally {
      setPrinting(false)
    }
  }

  return (
    <Card>
      <CardContent>
        <Stack spacing={3}>
          <Box>
            <Typography variant='subtitle2' color='text.secondary' gutterBottom>
              Trạng thái Zalo
            </Typography>
            <ReceiptZnsStatusSection znsStatus={znsStatus} znsLoading={znsLoading} compact />
          </Box>

          <Stack spacing={1.5}>
            <ReceiptZnsRetryButton
              fullWidth
              znsStatus={znsStatus}
              znsLoading={znsLoading}
              znsRetrying={znsRetrying}
              disabled={items.length === 0 || items.every(x => x.isActive === false) || cancelStatus?.isInvoiceActive === false}
              onRetry={onRetryZns}
            />
            <Button
              fullWidth
              variant='contained'
              startIcon={printing ? <CircularProgress size={16} color='inherit' /> : <i className='ri-printer-line' />}
              onClick={handlePrint}
              disabled={printing}
              sx={{ minHeight: 40 }}
            >
              {printing ? 'Đang tải...' : 'In biên lai'}
            </Button>
            {items.length > 0 && (items.every(x => x.isActive === false) || cancelStatus?.isInvoiceActive === false) ? (
              <Chip color='error' label='Biên lai đã bị hủy' />
            ) : cancelStatus?.hasPendingRequest ? (
              <Chip color='warning' label='Đang chờ duyệt hủy biên lai' />
            ) : items.length > 0 ? (
              <Button
                fullWidth
                variant='outlined'
                color='error'
                startIcon={<i className='ri-file-reduce-line' />}
                onClick={() => setCancelDialogOpen(true)}
                sx={{ minHeight: 40 }}
              >
                Yêu cầu hủy biên lai
              </Button>
            ) : null}
            <Button
              fullWidth
              color='secondary'
              variant='outlined'
              startIcon={<i className='ri-arrow-go-back-line' />}
              onClick={() => router.back()}
              sx={{ minHeight: 40 }}
            >
              Quay lại
            </Button>
          </Stack>
        </Stack>
      </CardContent>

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
    </Card>
  )
}

export default PreviewActions
