import { API_ENDPOINTS } from '@/constants/apiEndpoints'
import type {
  InvoiceCancellationReceiptStatusType,
  InvoiceCancellationRequestStatus,
  InvoiceCancellationRequestType
} from '@/types/apps/invoiceCancellationTypes'
import type { ResponseResult } from '@/types/common'
import { apiClient } from '@/utils/apiClient'
import { logger } from '@/utils/logger'

export interface GetInvoiceCancellationsParams {
  pageNumber?: number
  pageSize?: number
  status?: InvoiceCancellationRequestStatus
  receiptNumber?: string
  requestedByUserId?: string
  onlyMine?: boolean
  requestedFrom?: string
  requestedTo?: string
  keyword?: string
}

export interface CreateInvoiceCancellationRequest {
  invoiceId?: string
  receiptNumber?: string
  reason: string
}

export interface InvoiceCancellationPagedResult {
  totalRecords: number
  records: InvoiceCancellationRequestType[]
}

const getErrorMessage = (error: any, fallback: string) =>
  error?.response?.data?.message || error?.message || fallback

class InvoiceCancellationService {
  async getAll(params?: GetInvoiceCancellationsParams): Promise<ResponseResult<InvoiceCancellationPagedResult>> {
    try {
      const response = await apiClient.get<any>(API_ENDPOINTS.invoiceCancellations.root, { params })
      const apiResponse = response.data

      if (!apiResponse?.isSuccess) {
        return { success: false, message: apiResponse?.message || 'Không thể tải danh sách yêu cầu hủy biên lai' }
      }

      const payload = apiResponse.data
      const records = payload?.records ?? payload?.Records ?? []
      const totalRecords = Number(payload?.totalRecords ?? payload?.TotalRecords ?? records.length ?? 0)

      return {
        success: true,
        data: {
          totalRecords,
          records: Array.isArray(records) ? records : []
        }
      }
    } catch (error: any) {
      logger.error('InvoiceCancellationService', 'getAll', error)

      return { success: false, message: getErrorMessage(error, 'Không thể tải danh sách yêu cầu hủy biên lai') }
    }
  }

  async getByReceiptNumber(receiptNumber: string): Promise<ResponseResult<InvoiceCancellationReceiptStatusType>> {
    try {
      const response = await apiClient.get<any>(API_ENDPOINTS.invoiceCancellations.byReceipt(receiptNumber))
      const apiResponse = response.data

      if (!apiResponse?.isSuccess) {
        return { success: false, message: apiResponse?.message || 'Không thể kiểm tra trạng thái hủy biên lai' }
      }

      return { success: true, data: apiResponse.data }
    } catch (error: any) {
      logger.error('InvoiceCancellationService', 'getByReceiptNumber', error)

      return { success: false, message: getErrorMessage(error, 'Không thể kiểm tra trạng thái hủy biên lai') }
    }
  }

  async create(payload: CreateInvoiceCancellationRequest): Promise<ResponseResult<InvoiceCancellationRequestType>> {
    try {
      const response = await apiClient.post<any>(API_ENDPOINTS.invoiceCancellations.root, payload)
      const apiResponse = response.data

      if (!apiResponse?.isSuccess) {
        return { success: false, message: apiResponse?.message || 'Không thể gửi yêu cầu hủy biên lai' }
      }

      return {
        success: true,
        data: apiResponse.data,
        message: apiResponse.message || 'Đã gửi yêu cầu hủy biên lai, đang chờ Admin duyệt.'
      }
    } catch (error: any) {
      logger.error('InvoiceCancellationService', 'create', error)

      return { success: false, message: getErrorMessage(error, 'Không thể gửi yêu cầu hủy biên lai') }
    }
  }

  async cancel(id: string): Promise<ResponseResult<InvoiceCancellationRequestType>> {
    try {
      const response = await apiClient.post<any>(API_ENDPOINTS.invoiceCancellations.cancel(id))
      const apiResponse = response.data

      if (!apiResponse?.isSuccess) {
        return { success: false, message: apiResponse?.message || 'Không thể hủy yêu cầu' }
      }

      return {
        success: true,
        data: apiResponse.data,
        message: apiResponse.message || 'Đã hủy yêu cầu hủy biên lai.'
      }
    } catch (error: any) {
      logger.error('InvoiceCancellationService', 'cancel', error)

      return { success: false, message: getErrorMessage(error, 'Không thể hủy yêu cầu') }
    }
  }

  async approve(id: string, note?: string): Promise<ResponseResult<InvoiceCancellationRequestType>> {
    try {
      const response = await apiClient.post<any>(API_ENDPOINTS.invoiceCancellations.approve(id), { note })
      const apiResponse = response.data

      if (!apiResponse?.isSuccess) {
        return { success: false, message: apiResponse?.message || 'Không thể duyệt yêu cầu hủy biên lai' }
      }

      return {
        success: true,
        data: apiResponse.data,
        message: apiResponse.message || 'Đã duyệt hủy biên lai.'
      }
    } catch (error: any) {
      logger.error('InvoiceCancellationService', 'approve', error)

      return { success: false, message: getErrorMessage(error, 'Không thể duyệt yêu cầu hủy biên lai') }
    }
  }

  async reject(id: string, reason: string): Promise<ResponseResult<InvoiceCancellationRequestType>> {
    try {
      const response = await apiClient.post<any>(API_ENDPOINTS.invoiceCancellations.reject(id), { reason })
      const apiResponse = response.data

      if (!apiResponse?.isSuccess) {
        return { success: false, message: apiResponse?.message || 'Không thể từ chối yêu cầu hủy biên lai' }
      }

      return {
        success: true,
        data: apiResponse.data,
        message: apiResponse.message || 'Đã từ chối yêu cầu hủy biên lai.'
      }
    } catch (error: any) {
      logger.error('InvoiceCancellationService', 'reject', error)

      return { success: false, message: getErrorMessage(error, 'Không thể từ chối yêu cầu hủy biên lai') }
    }
  }
}

const invoiceCancellationService = new InvoiceCancellationService()

export default invoiceCancellationService
