# MediCare Architecture

Dự án MediCare là ứng dụng mô phỏng hệ thống đặt lịch khám giữa bệnh nhân và bác sĩ bằng TypeScript, chạy phía client với dữ liệu mô phỏng (không có backend server hay database thực tế).

## Kiến trúc 4 tầng

1. **UI / Presentation Layer**: Hiển thị giao diện và nhận thao tác từ người dùng; gọi tới API Layer thay vì truy cập trực tiếp logic xử lý hoặc dữ liệu thô.
2. **API Layer**: Đóng vai trò hợp đồng giao tiếp (`ApiResponse<T>`, `ApiError`, `ErrorCode` và các hợp đồng chức năng theo từng bước) giữa UI Layer và Service / Business Logic Layer.
3. **Service / Business Logic Layer**: Xử lý quy tắc nghiệp vụ, kiểm tra dữ liệu và điều phối các thao tác.
4. **Data Layer / Mock Repository**: Cung cấp và thao tác dữ liệu giả lập (mock data / in-memory).