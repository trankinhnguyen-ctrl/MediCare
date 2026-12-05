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

## PatientResponse

`PatientResponse` là dữ liệu Patient an toàn để trả cho Frontend:

- `id: string`
- `fullName: string`
- `phone: string`
- `email?: string`
- `dob: string`
- `gender: Gender`
- `createdAt: string`

`PatientResponse` không chứa `password`. Password chỉ tồn tại trong Patient nội bộ.

## ApiResponse<T>
Kiểu generic discriminated union:
- Thành công: `{ success: true; data: T }`
- Thất bại: `{ success: false; error: ApiError }`