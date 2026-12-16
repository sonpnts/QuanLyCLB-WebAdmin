'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'

import Link from 'next/link'

import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import InputAdornment from '@mui/material/InputAdornment'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Select from '@mui/material/Select'
import Tab from '@mui/material/Tab'
import TablePagination from '@mui/material/TablePagination'
import Tabs from '@mui/material/Tabs'
import TextField from '@mui/material/TextField'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'

import { toast } from 'react-toastify'

import { useAuth } from '@/contexts/authContext'
import invoiceCancellationService from '@/services/invoiceCancellationService'
import type {
  InvoiceCancellationRequestStatus,
  InvoiceCancellationRequestType
} from '@/types/apps/invoiceCancellationTypes'
import { cancellationStatusMeta, normalizeCancellationStatus } from '@/types/apps/invoiceCancellationTypes'
import { paymentMethodLabels } from '@/types/apps/paymentTypes'
import { formatDateTimeVN } from '@/utils/dateTime'
import { hasPermission } from '@/utils/permissionUtils'
import { hasAdminRole } from '@/utils/roleUtils'
import ReceiptPreviewDialog from '@/views/apps/invoice/preview/ReceiptPreviewDialog'
import RequestCancelInvoiceDialog from '@/views/apps/invoice/shared/RequestCancelInvoiceDialog'

import tableStyles from '@core/styles/table.module.css'

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', maximumFractionDigits: 0 }).format(amount)

const InvoiceCancelRequestsView = () => {
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  const { auth } = useAuth()

  const isAdmin = useMemo(
    () => hasPermission(auth?.permissions, 'InvoiceCancel.Approve') || hasAdminRole(auth?.roles),
    [auth?.permissions, auth?.roles]
  )

  const currentUserId = auth?.user?.id

  const [tab, setTab] = useState<'pending' | 'all' | 'mine'>(isAdmin ? 'pending' : 'mine')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [page, setPage] = useState(0)
  const [rowsPerPage, setRowsPerPage] = useState(10)

  const [rows, setRows] = useState<InvoiceCancellationRequestType[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const [previewReceiptNumber, setPreviewReceiptNumber] = useState<string | null>(null)
  const [previewOpen, setPreviewOpen] = useState(false)

  const [createLookupOpen, setCreateLookupOpen] = useState(false)
  const [lookupReceiptInput, setLookupReceiptInput] = useState('')
  const [targetReceiptNumber, setTargetReceiptNumber] = useState<string | null>(null)
  const [requestDialogOpen, setRequestDialogOpen] = useState(false)

  const [approveTarget, setApproveTarget] = useState<InvoiceCancellationRequestType | null>(null)
  const [approveNote, setApproveNote] = useState('')
  const [rejectTarget, setRejectTarget] = useState<InvoiceCancellationRequestType | null>(null)
  const [rejectReason, setRejectReason] = useState('')
  const [withdrawTarget, setWithdrawTarget] = useState<InvoiceCancellationRequestType | null>(null)
  const [processing, setProcessing] = useState(false)

  useEffect(() => {
    setTab(isAdmin ? 'pending' : 'mine')
  }, [isAdmin])

  const loadData = useCallback(async () => {
    setLoading(true)

    try {
      const effectiveStatus: InvoiceCancellationRequestStatus | undefined =
        tab === 'pending' && isAdmin
          ? 0
          : statusFilter !== ''
            ? (Number(statusFilter) as InvoiceCancellationRequestStatus)
            : undefined

      const res = await invoiceCancellationService.getAll({
        pageNumber: page + 1,
        pageSize: rowsPerPage,
        status: effectiveStatus,
        onlyMine: !isAdmin || tab === 'mine' ? true : undefined,
        keyword: search.trim() || undefined,
        requestedFrom: dateFrom || undefined,
        requestedTo: dateTo || undefined
      })

      if (res.success && res.data) {
        setRows(res.data.records)
        setTotalCount(res.data.totalRecords)
      } else {
        setRows([])
        setTotalCount(0)
        if (res.message) toast.error(res.message)
      }
    } finally {
      setLoading(false)
    }
  }, [dateFrom, dateTo, isAdmin, page, rowsPerPage, search, statusFilter, tab])

  useEffect(() => {
    void loadData()
  }, [loadData])

  const handleApprove = async () => {
    if (!approveTarget) return
    setProcessing(true)

    try {
      const res = await invoiceCancellationService.approve(approveTarget.id, approveNote.trim() || undefined)

      if (!res.success) {
        toast.error(res.message || 'Không thể duyệt yêu cầu hủy biên lai.')
        
return
      }

      toast.success(res.message || 'Đã duyệt hủy biên lai.')
      setApproveTarget(null)
      setApproveNote('')
      await loadData()
    } finally {
      setProcessing(false)
    }
  }

  const handleReject = async () => {
    if (!rejectTarget) return
    const trimmed = rejectReason.trim()

    if (!trimmed) {
      toast.error('Vui lòng nhập lý do từ chối.')
      
return
    }

    setProcessing(true)

    try {
      const res = await invoiceCancellationService.reject(rejectTarget.id, trimmed)

      if (!res.success) {
        toast.error(res.message || 'Không thể từ chối yêu cầu.')
        
return
      }

      toast.success(res.message || 'Đã từ chối yêu cầu hủy biên lai.')
      setRejectTarget(null)
      setRejectReason('')
      await loadData()
    } finally {
      setProcessing(false)
    }
  }

  const handleWithdraw = async () => {
    if (!withdrawTarget) return
    setProcessing(true)

    try {
      const res = await invoiceCancellationService.cancel(withdrawTarget.id)

      if (!res.success) {
        toast.error(res.message || 'Không thể hủy yêu cầu.')
        
return
      }

      toast.success(res.message || 'Đã hủy yêu cầu hủy biên lai.')
      setWithdrawTarget(null)
      await loadData()
    } finally {
      setProcessing(false)
    }
  }

  const openReceiptPreview = (receiptNumber: string) => {
    setPreviewReceiptNumber(receiptNumber)
    setPreviewOpen(true)
  }

  const renderStatusChip = (status: InvoiceCancellationRequestType['status']) => {
    const code = normalizeCancellationStatus(status)
    const meta = cancellationStatusMeta[code]

    return <Chip size='small' color={meta.color} variant='tonal' label={meta.label} />
  }

  const renderActions = (row: InvoiceCancellationRequestType) => {
    const code = normalizeCancellationStatus(row.status)
    const isPending = code === 0
    const isMine = Boolean(currentUserId && row.requestedByUserId.toLowerCase() === currentUserId.toLowerCase())

    if (!isPending) {
      return (
        <Typography variant='caption' color='text.secondary'>
          {row.reviewedByUserName ? `${row.reviewedByUserName}` : '-'}
        </Typography>
      )
    }

    return (
      <Box className='flex items-center gap-1.5 flex-wrap'>
        {isAdmin && (
          <>
            <Button
              size='small'
              variant='contained'
              color='success'
              startIcon={<i className='ri-check-line' />}
              onClick={() => {
                setApproveNote('')
                setApproveTarget(row)
              }}
            >
              Duyệt
            </Button>
            <Button
              size='small'
              variant='outlined'
              color='error'
              startIcon={<i className='ri-close-line' />}
              onClick={() => {
                setRejectReason('')
                setRejectTarget(row)
              }}
            >
              Từ chối
            </Button>
          </>
        )}
        {isMine && (
          <Button
            size='small'
            variant='outlined'
            color='secondary'
            startIcon={<i className='ri-arrow-go-back-line' />}
            onClick={() => setWithdrawTarget(row)}
          >
            Hủy yêu cầu
          </Button>
        )}
      </Box>
    )
  }

  return (
    <Box className='flex flex-col gap-4'>
      <Box className='flex items-center justify-between gap-3 flex-wrap'>
        <Box>
          <Typography variant='h5'>Hủy biên lai</Typography>
          <Typography variant='body2' color='text.secondary'>
            {isAdmin
              ? 'Quản lý và xét duyệt các yêu cầu hủy biên lai thu tiền.'
              : 'Theo dõi danh sách yêu cầu hủy biên lai của bạn và hủy yêu cầu khi đang chờ duyệt.'}
          </Typography>
        </Box>

        <Box className='flex items-center gap-2 flex-wrap'>
          <Button
            component={Link}
            href='/apps/invoice/list'
            variant='outlined'
            startIcon={<i className='ri-wallet-line' />}
          >
            Danh sách biên lai
          </Button>
          <Button
            variant='contained'
            color='error'
            startIcon={<i className='ri-file-reduce-line' />}
            onClick={() => {
              setLookupReceiptInput('')
              setCreateLookupOpen(true)
            }}
          >
            Tạo yêu cầu hủy
          </Button>
        </Box>
      </Box>

      <Card>
        {isAdmin && (
          <>
            <Tabs
              value={tab}
              onChange={(_, next) => {
                setTab(next)
                setPage(0)
              }}
              sx={{ px: 3 }}
            >
              <Tab value='pending' label='Chờ duyệt' />
              <Tab value='all' label='Tất cả yêu cầu' />
              <Tab value='mine' label='Yêu cầu của tôi' />
            </Tabs>
            <Divider />
          </>
        )}

        <CardContent className='flex flex-col gap-3'>
          <div className='flex gap-3 flex-wrap items-center'>
            <TextField
              size='small'
              placeholder='Tìm số biên lai, học viên, lý do, người yêu cầu...'
              value={search}
              onChange={e => {
                setSearch(e.target.value)
                setPage(0)
              }}
              slotProps={{
                input: {
                  startAdornment: (
                    <InputAdornment position='start'>
                      <i className='ri-search-line text-textSecondary' />
                    </InputAdornment>
                  )
                }
              }}
              sx={{ minWidth: { xs: '100%', sm: 320 } }}
            />

            {(!isAdmin || tab !== 'pending') && (
              <FormControl size='small' sx={{ minWidth: 180 }}>
                <InputLabel>Trạng thái</InputLabel>
                <Select
                  value={statusFilter}
                  label='Trạng thái'
                  onChange={e => {
                    setStatusFilter(e.target.value)
                    setPage(0)
                  }}
                >
                  <MenuItem value=''>Tất cả</MenuItem>
                  <MenuItem value='0'>Chờ duyệt</MenuItem>
                  <MenuItem value='1'>Đã duyệt</MenuItem>
                  <MenuItem value='2'>Từ chối</MenuItem>
                  <MenuItem value='3'>Đã hủy yêu cầu</MenuItem>
                </Select>
              </FormControl>
            )}

            <TextField
              size='small'
              label='Từ ngày'
              type='date'
              value={dateFrom}
              onChange={e => {
                setDateFrom(e.target.value)
                setPage(0)
              }}
              slotProps={{ inputLabel: { shrink: true } }}
            />
            <TextField
              size='small'
              label='Đến ngày'
              type='date'
              value={dateTo}
              onChange={e => {
                setDateTo(e.target.value)
                setPage(0)
              }}
              slotProps={{ inputLabel: { shrink: true } }}
            />

            <Button
              variant='outlined'
              color='secondary'
              onClick={() => {
                setSearch('')
                setStatusFilter('')
                setDateFrom('')
                setDateTo('')
                setPage(0)
              }}
            >
              Đặt lại
            </Button>
          </div>
        </CardContent>

        <Divider />

        {loading ? (
          <Box display='flex' justifyContent='center' p={8}>
            <CircularProgress />
          </Box>
        ) : rows.length === 0 ? (
          <Box className='flex flex-col items-center justify-center gap-2 py-12 px-4'>
            <i className='ri-file-list-3-line text-4xl text-textSecondary' />
            <Typography color='text.secondary'>Không có yêu cầu hủy biên lai nào.</Typography>
          </Box>
        ) : isMobile ? (
          <div>
            {rows.map((row, idx) => (
              <Box key={row.id} className='p-4 flex flex-col gap-2'>
                {idx > 0 && <Divider className='mb-2' />}
                <Box className='flex items-start justify-between gap-2'>
                  <Box>
                    <Button
                      size='small'
                      variant='text'
                      sx={{ p: 0, minWidth: 0, fontWeight: 700, fontFamily: 'monospace' }}
                      onClick={() => openReceiptPreview(row.invoiceNumber)}
                    >
                      {row.invoiceNumber}
                    </Button>
                    <Typography variant='body2' fontWeight={600}>
                      {row.studentOrBuyerName}
                    </Typography>
                    {row.className && (
                      <Typography variant='caption' color='text.secondary'>
                        {row.className}
                      </Typography>
                    )}
                  </Box>
                  <Box className='text-end'>
                    <Typography fontWeight={700} color='error.main'>
                      {formatCurrency(row.invoiceFinalAmount)}
                    </Typography>
                    {renderStatusChip(row.status)}
                  </Box>
                </Box>

                <Box className='flex gap-1 flex-wrap'>
                  {row.hasProducts && <Chip size='small' variant='outlined' color='info' label='Có sản phẩm (hoàn kho)' />}
                  {row.hasSubsequentCashHandover && (
                    <Chip size='small' variant='outlined' color='warning' label='Có bàn giao sau ngày thu' />
                  )}
                </Box>

                <Typography variant='body2'>
                  <strong>Lý do:</strong> {row.reason}
                </Typography>

                <Typography variant='caption' color='text.secondary'>
                  Người gửi: {row.requestedByUserName} · {formatDateTimeVN(row.requestedAt)}
                </Typography>

                {row.reviewNote && (
                  <Typography variant='caption' color='text.secondary'>
                    Ghi chú duyệt: {row.reviewNote} ({row.reviewedByUserName || '-'})
                  </Typography>
                )}

                <Box className='pt-1'>{renderActions(row)}</Box>
              </Box>
            ))}
          </div>
        ) : (
          <div className='overflow-x-auto'>
            <table className={tableStyles.table}>
              <thead>
                <tr>
                  <th>Biên lai</th>
                  <th>Học viên / Lớp</th>
                  <th className='text-end'>Số tiền</th>
                  <th>Lý do hủy</th>
                  <th>Người yêu cầu</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(row => (
                  <tr key={row.id}>
                    <td>
                      <Tooltip title='Xem chi tiết biên lai'>
                        <Button
                          size='small'
                          variant='text'
                          sx={{ p: 0, minWidth: 0, fontWeight: 700, fontFamily: 'monospace' }}
                          onClick={() => openReceiptPreview(row.invoiceNumber)}
                        >
                          {row.invoiceNumber}
                        </Button>
                      </Tooltip>
                      <Typography variant='caption' display='block' color='text.secondary'>
                        {row.paymentDate ? formatDateTimeVN(row.paymentDate) : '-'}
                      </Typography>
                      <Box className='flex gap-1 flex-wrap mt-1'>
                        {row.method !== null && row.method !== undefined && (
                          <Chip size='small' variant='tonal' color='secondary' label={paymentMethodLabels[row.method] || '-'} />
                        )}
                        {row.hasProducts && <Chip size='small' variant='outlined' color='info' label='Có SP' />}
                      </Box>
                    </td>

                    <td>
                      <Typography variant='body2' fontWeight={600}>
                        {row.studentOrBuyerName}
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        {row.className || '-'}
                      </Typography>
                      {row.hasSubsequentCashHandover && (
                        <Box mt={0.5}>
                          <Chip size='small' variant='outlined' color='warning' label='Đã bàn giao sau ngày thu' />
                        </Box>
                      )}
                    </td>

                    <td className='text-end'>
                      <Typography fontWeight={700} color='error.main'>
                        {formatCurrency(row.invoiceFinalAmount)}
                      </Typography>
                    </td>

                    <td style={{ maxWidth: 280 }}>
                      <Typography variant='body2' sx={{ whiteSpace: 'pre-wrap' }}>
                        {row.reason}
                      </Typography>
                      {row.reviewNote && (
                        <Typography variant='caption' color='text.secondary' display='block' sx={{ mt: 0.5 }}>
                          Ghi chú duyệt: {row.reviewNote}
                        </Typography>
                      )}
                    </td>

                    <td>
                      <Typography variant='body2' fontWeight={500}>
                        {row.requestedByUserName}
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        {formatDateTimeVN(row.requestedAt)}
                      </Typography>
                    </td>

                    <td>
                      {renderStatusChip(row.status)}
                      {row.reviewedAt && (
                        <Typography variant='caption' color='text.secondary' display='block' sx={{ mt: 0.5 }}>
                          {formatDateTimeVN(row.reviewedAt)}
                        </Typography>
                      )}
                    </td>

                    <td>{renderActions(row)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <TablePagination
          rowsPerPageOptions={[10, 25, 50]}
          component='div'
          className='border-bs'
          count={totalCount}
          rowsPerPage={rowsPerPage}
          page={page}
          onPageChange={(_, nextPage) => setPage(nextPage)}
          onRowsPerPageChange={e => {
            setRowsPerPage(Number(e.target.value))
            setPage(0)
          }}
          labelRowsPerPage={isMobile ? 'Số dòng:' : 'Số dòng mỗi trang:'}
          labelDisplayedRows={({ from, to, count }) => `${from}-${to} / ${count}`}
        />
      </Card>

      {/* Dialog nhập số biên lai để tạo yêu cầu hủy trực tiếp */}
      <Dialog open={createLookupOpen} onClose={() => setCreateLookupOpen(false)} maxWidth='xs' fullWidth>
        <DialogTitle>Nhập số biên lai cần hủy</DialogTitle>
        <DialogContent dividers>
          <TextField
            label='Số biên lai'
            placeholder='Ví dụ: 2612150912345'
            value={lookupReceiptInput}
            onChange={e => setLookupReceiptInput(e.target.value)}
            fullWidth
            autoFocus
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCreateLookupOpen(false)} variant='outlined' color='secondary'>
            Đóng
          </Button>
          <Button
            variant='contained'
            color='error'
            disabled={!lookupReceiptInput.trim()}
            onClick={() => {
              setTargetReceiptNumber(lookupReceiptInput.trim())
              setCreateLookupOpen(false)
              setRequestDialogOpen(true)
            }}
          >
            Tiếp tục
          </Button>
        </DialogActions>
      </Dialog>

      <RequestCancelInvoiceDialog
        open={requestDialogOpen}
        receiptNumber={targetReceiptNumber}
        onClose={() => {
          setRequestDialogOpen(false)
          setTargetReceiptNumber(null)
        }}
        onSubmitted={() => {
          void loadData()
        }}
      />

      {/* Dialog duyệt hủy biên lai */}
      <Dialog open={Boolean(approveTarget)} onClose={() => !processing && setApproveTarget(null)} maxWidth='sm' fullWidth>
        <DialogTitle>Xác nhận duyệt hủy biên lai</DialogTitle>
        <DialogContent dividers>
          {approveTarget && (
            <Box className='flex flex-col gap-3'>
              <Alert severity='warning'>
                Sau khi duyệt, hệ thống sẽ thực hiện đồng bộ:
                <ul className='mbs-1 mis-4'>
                  <li>Vô hiệu hóa biên lai <strong>{approveTarget.invoiceNumber}</strong> và toàn bộ chi tiết thu / lượt bán hàng.</li>
                  <li>Vô hiệu hóa ZNS log và Audit log của biên lai này.</li>
                  {approveTarget.hasProducts && <li>Tự động cộng lại số lượng tồn kho cho các sản phẩm trong biên lai.</li>}
                  <li>Gửi email thông báo kết quả duyệt tới <strong>{approveTarget.requestedByUserName}</strong>.</li>
                </ul>
              </Alert>

              {approveTarget.hasSubsequentCashHandover && (
                <Alert severity='error'>
                  Lưu ý: Người thu đã có phiếu bàn giao tiền sau ngày thu của biên lai này. Vui lòng kiểm tra đối soát bàn giao tiền sau khi hủy.
                </Alert>
              )}

              <Box sx={{ p: 2, borderRadius: 1, bgcolor: 'action.hover' }}>
                <Typography variant='body2'>
                  <strong>Học viên / Người nộp:</strong> {approveTarget.studentOrBuyerName}
                </Typography>
                <Typography variant='body2'>
                  <strong>Số tiền:</strong> {formatCurrency(approveTarget.invoiceFinalAmount)}
                </Typography>
                <Typography variant='body2'>
                  <strong>Lý do yêu cầu:</strong> {approveTarget.reason}
                </Typography>
              </Box>

              <TextField
                label='Ghi chú duyệt (không bắt buộc)'
                value={approveNote}
                onChange={e => setApproveNote(e.target.value)}
                multiline
                minRows={2}
                fullWidth
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setApproveTarget(null)} disabled={processing} variant='outlined' color='secondary'>
            Đóng
          </Button>
          <Button
            onClick={handleApprove}
            disabled={processing}
            variant='contained'
            color='success'
            startIcon={processing ? <CircularProgress size={16} color='inherit' /> : <i className='ri-check-line' />}
          >
            {processing ? 'Đang duyệt...' : 'Xác nhận duyệt'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog từ chối */}
      <Dialog open={Boolean(rejectTarget)} onClose={() => !processing && setRejectTarget(null)} maxWidth='sm' fullWidth>
        <DialogTitle>Từ chối yêu cầu hủy biên lai</DialogTitle>
        <DialogContent dividers>
          {rejectTarget && (
            <Box className='flex flex-col gap-3'>
              <Typography variant='body2'>
                Từ chối yêu cầu hủy biên lai <strong>{rejectTarget.invoiceNumber}</strong> ({formatCurrency(rejectTarget.invoiceFinalAmount)}) của{' '}
                <strong>{rejectTarget.requestedByUserName}</strong>.
              </Typography>
              <TextField
                label='Lý do từ chối'
                placeholder='Nhập lý do từ chối...'
                value={rejectReason}
                onChange={e => setRejectReason(e.target.value)}
                multiline
                minRows={3}
                fullWidth
                required
                autoFocus
              />
            </Box>
          )}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setRejectTarget(null)} disabled={processing} variant='outlined' color='secondary'>
            Đóng
          </Button>
          <Button
            onClick={handleReject}
            disabled={processing || !rejectReason.trim()}
            variant='contained'
            color='error'
          >
            {processing ? 'Đang xử lý...' : 'Xác nhận từ chối'}
          </Button>
        </DialogActions>
      </Dialog>

      {/* Dialog người dùng tự hủy yêu cầu */}
      <Dialog open={Boolean(withdrawTarget)} onClose={() => !processing && setWithdrawTarget(null)} maxWidth='xs' fullWidth>
        <DialogTitle>Hủy yêu cầu</DialogTitle>
        <DialogContent dividers>
          <Typography variant='body2'>
            Bạn có chắc muốn hủy yêu cầu hủy biên lai <strong>{withdrawTarget?.invoiceNumber}</strong> đang chờ duyệt không?
          </Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setWithdrawTarget(null)} disabled={processing} variant='outlined' color='secondary'>
            Đóng
          </Button>
          <Button onClick={handleWithdraw} disabled={processing} variant='contained' color='error'>
            {processing ? 'Đang xử lý...' : 'Hủy yêu cầu'}
          </Button>
        </DialogActions>
      </Dialog>

      <ReceiptPreviewDialog
        open={previewOpen}
        receiptNumber={previewReceiptNumber}
        onClose={() => {
          setPreviewOpen(false)
          setPreviewReceiptNumber(null)
        }}
      />
    </Box>
  )
}

export default InvoiceCancelRequestsView
