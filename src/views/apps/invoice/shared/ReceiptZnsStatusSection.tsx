'use client'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

import type { ReceiptZnsStatusType } from '@/types/apps/paymentTypes'
import { formatDateTimeVN } from '@/utils/dateTime'

export const shouldStopReceiptZnsPolling = (status: ReceiptZnsStatusType | null | undefined): boolean => {
  if (!status) return false

  return Boolean(status.isSent || status.hasTuition === false || status.hasZaloUserId === false)
}

type StatusProps = {
  znsStatus: ReceiptZnsStatusType | null
  znsLoading: boolean
  compact?: boolean
}

export const ReceiptZnsStatusSection = ({ znsStatus, znsLoading, compact = false }: StatusProps) => {
  if (znsLoading) {
    return (
      <Box display='flex' alignItems='center' gap={1.5} mt={compact ? 0 : 1}>
        <CircularProgress size={16} />
        <Typography variant='body2'>Đang kiểm tra trạng thái gửi...</Typography>
      </Box>
    )
  }

  if (!znsStatus) {
    return <Typography variant='body2'>Chưa có lịch sử gửi Zalo.</Typography>
  }

  if (znsStatus.hasTuition === false) {
    return (
      <Box display='flex' alignItems='center' gap={1.5} flexWrap='wrap' mt={compact ? 0 : 1}>
        <Chip size='small' variant='outlined' color='default' label='Không áp dụng ZNS' />
        <Typography variant='caption' color='text.secondary'>
          {znsStatus.errorMessage || 'Biên lai không có khoản học phí nên không gửi ZNS.'}
        </Typography>
      </Box>
    )
  }

  const mainLabel = znsStatus.isSent ? 'Đã gửi' : znsStatus.hasLog ? 'Gửi thất bại' : 'Chưa gửi'
  const mainColor = znsStatus.isSent ? 'success' : znsStatus.hasLog ? 'error' : 'warning'

  return (
    <Box display='flex' flexDirection='column' gap={1} mt={compact ? 0 : 1}>
      <Box display='flex' alignItems='center' gap={1.5} flexWrap='wrap'>
        <Chip size='small' color={mainColor} label={mainLabel} />
        {!znsStatus.isSent && znsStatus.hasZaloUserId === false && (
          <Typography variant='caption' color='warning.main'>
            Học viên chưa có ZaloUserId — nút gửi Zalo chưa thể hoạt động.
          </Typography>
        )}
      </Box>
      {znsStatus.monthlyStatuses && znsStatus.monthlyStatuses.length > 0 && (
        <Box display='flex' flexDirection='column' gap={0.5}>
          {znsStatus.monthlyStatuses.map(ms => {
            const monthColor = ms.isSent ? 'success' : ms.hasLog ? 'error' : 'warning'
            const monthText = ms.isSent ? 'Đã gửi' : ms.hasLog ? 'Gửi thất bại' : 'Chưa gửi'

            return (
              <Box key={`${ms.forMonth}-${ms.forYear}`} display='flex' alignItems='center' gap={1.5} flexWrap='wrap'>
                <Chip size='small' variant='outlined' color={monthColor} label={ms.monthLabel} />
                <Typography
                  variant='caption'
                  color={ms.isSent ? 'success.main' : ms.hasLog ? 'error.main' : 'warning.main'}
                >
                  {monthText}
                </Typography>
                {ms.sentAt && (
                  <Typography variant='caption' color='text.secondary'>
                    {formatDateTimeVN(ms.sentAt)}
                  </Typography>
                )}
                {ms.hasLog && !ms.isSent && ms.errorMessage && (
                  <Typography variant='caption' color='error.main'>
                    {ms.errorMessage}
                  </Typography>
                )}
              </Box>
            )
          })}
        </Box>
      )}
    </Box>
  )
}

type RetryButtonProps = {
  znsStatus: ReceiptZnsStatusType | null
  znsLoading: boolean
  znsRetrying: boolean
  disabled?: boolean
  fullWidth?: boolean
  onRetry: () => void
}

export const ReceiptZnsRetryButton = ({
  znsStatus,
  znsLoading,
  znsRetrying,
  disabled = false,
  fullWidth = false,
  onRetry
}: RetryButtonProps) => {
  if (!znsStatus || znsStatus.hasTuition === false || znsStatus.isSent) {
    return null
  }

  const missingZaloUserId = znsStatus.hasZaloUserId === false
  const canClick = Boolean(znsStatus.canRetry && !missingZaloUserId)
  const isDisabled = !canClick || znsRetrying || znsLoading || disabled
  const buttonLabel = znsStatus.hasLog ? 'Gửi lại Zalo' : 'Gửi Zalo'

  const button = (
    <Button
      fullWidth={fullWidth}
      variant='contained'
      color='info'
      startIcon={znsRetrying ? <CircularProgress size={16} color='inherit' /> : <i className='ri-whatsapp-line' />}
      onClick={onRetry}
      disabled={isDisabled}
      sx={{ minHeight: 40 }}
    >
      {buttonLabel}
    </Button>
  )

  if (missingZaloUserId) {
    return (
      <Tooltip title='Học viên chưa có ZaloUserId nên không thể gửi thông báo Zalo'>
        <span style={{ display: fullWidth ? 'block' : 'inline-flex', width: fullWidth ? '100%' : 'auto' }}>
          {button}
        </span>
      </Tooltip>
    )
  }

  return button
}
