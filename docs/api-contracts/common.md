# Common Contract

Common Contract định nghĩa kiểu dữ liệu phản hồi chuẩn và mã lỗi dùng chung trong MediCare.

## ErrorCode
- `VALIDATION_ERROR`
- `NOT_FOUND`
- `CONFLICT`
- `UNAUTHORIZED`
- `FORBIDDEN`
- `INTERNAL_ERROR`

## ApiError
Interface gồm:
- `code: ErrorCode`
- `message: string`

## ApiResponse<T>
Kiểu generic discriminated union:
- Thành công: `{ success: true; data: T }`
- Thất bại: `{ success: false; error: ApiError }`