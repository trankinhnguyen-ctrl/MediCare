Dưới đây là bản dịch tiếng Việt đầy đủ, chính xác và giữ nguyên tên kỹ thuật/mã lỗi/trạng thái của tài liệu **MediCare — API Design Finalization**.

---

# MediCare — Chốt Thiết Kế API (API Design Finalization)

* **Tài liệu:** API Design Final
* **Phiên bản:** 1.0
* **Dự án:** MediCare — Đặt lịch khám Bác sĩ - Bệnh nhân
* **Công nghệ:** TypeScript / Mock Data
* **Kiến trúc:** UI → API → Service → Repository
* **Trạng thái:** Baseline thiết kế đã được phê duyệt

---

## 1. Kiến trúc

MediCare sử dụng kiến trúc 4 tầng:

1. **UI / Presentation Layer** (Tầng Giao diện / Trình bày)
2. **API Layer** (Tầng API)
3. **Service / Business Logic Layer** (Tầng Nghiệp vụ / Logic nghiệp vụ)
4. **Data Layer / Mock Repository** (Tầng Dữ liệu / Mock Repository)

### Các quy tắc kiến trúc

* UI không truy cập trực tiếp vào Mock Data.
* UI không thực thi trực tiếp Business Logic.
* API cung cấp các interface dạng hàm (function-based interfaces).
* Service xử lý business logic và validation.
* Repository xử lý việc truy xuất và cập nhật dữ liệu.
* API đóng vai trò cầu nối giữa UI và Service.
* Ứng dụng không yêu cầu HTTP server hay database thực tế.

---

## 2. Các nhóm API

### 2.1 Auth API

* `registerPatient()`
* `requestOTP()`
* `verifyOTP()`
* `loginPatient()`
* `logoutPatient()`
* `getCurrentPatient()`

### 2.2 Doctor API

* `getDoctors()`
* `getDoctorById()`
* `searchDoctors()`
* `filterDoctors()`
* `getSpecialties()`
* `getHospitals()`

### 2.3 Schedule API

* `getDoctorSchedules()`
* `getScheduleById()`
* `getAvailableSlots()`
* `getSlotById()`

### 2.4 Appointment API

* `createAppointment()`
* `cancelAppointment()`
* `getAppointmentById()`
* `getPatientAppointments()`
* `getDoctorAppointments()`
* `rescheduleAppointmentDoctor()`

### 2.5 Notification API

* `getPatientNotifications()`
* `getNotificationById()`
* `markNotificationAsRead()`

---

## 3. Kiểu phản hồi API dùng chung (Common API Response)

```ts
interface ApiResponse<T> {
    success: boolean;
    data: T | null;
    error: ApiError | null;
}

interface ApiError {
    code: string;
    message: string;
}

```

Mọi API đều phải sử dụng cấu trúc phản hồi dùng chung này.

---

## 4. Hợp đồng API (API Contracts)

### 4.1 Auth

| Function | Input | Output |
| --- | --- | --- |
| `registerPatient` | FullName, Phone, Email?, Password, DOB, Gender | PatientResponse |
| `requestOTP` | Phone | OTP Expiry |
| `verifyOTP` | Phone, OTP | Verified |
| `loginPatient` | Phone, Password | PatientResponse |
| `logoutPatient` | None | null |
| `getCurrentPatient` | Current Session | PatientResponse |

**Các quy tắc:**

* `PatientResponse` không chứa password; password chỉ được giữ trong dữ liệu Patient nội bộ để xác thực.
* OTP gồm 6 chữ số.
* OTP hết hạn sau 5 phút.
* OTP chỉ được xác minh một lần.
* OTP và trạng thái xác minh được lưu độc lập theo số điện thoại.
* Yêu cầu OTP mới sẽ vô hiệu hóa OTP và trạng thái xác minh cũ của cùng số điện thoại.
* Trạng thái xác minh giữ hiệu lực đến hết thời hạn của challenge, không gia hạn sau khi xác minh thành công.
* Đăng ký phải dùng đúng số điện thoại đã xác minh và không được dùng xác minh của số khác.
* OTP challenge chỉ bị xóa sau đăng ký thành công hoặc khi hết hạn.
* OTP sai không đánh dấu challenge đã xác minh.
* Số điện thoại đã đăng ký thì không thể đăng ký lại.
* Email là tùy chọn; nếu được cung cấp thì phải duy nhất.
* `fullName`, `phone`, `password`, `dob` bắt buộc; `dob` không được nằm trong tương lai.
* `gender` phải thuộc `Gender` type hiện có: `MALE`, `FEMALE`, `OTHER`.
* Đăng ký chỉ diễn ra sau khi xác thực OTP thành công.
* Đăng nhập tạo một session giả lập.
* Đăng xuất xóa session.
* `getCurrentPatient` lấy thông tin bệnh nhân gắn với session hiện tại.
* OTP debug chỉ tồn tại cho test, hoặc development/demo khi `OTP_DEBUG_ENABLED=true`; production luôn tắt OTP debug.
* `requestOTP` không trả OTP debug trong response mặc định.

### 4.2 Doctor

| Function | Input | Output |
| --- | --- | --- |
| `getDoctors` | `page?`, `limit?` | Doctor List + Pagination |
| `getDoctorById` | `doctorId` | Doctor |
| `searchDoctors` | `keyword` | Doctor List |
| `filterDoctors` | `specialtyId?`, `hospitalId?` | Doctor List |
| `getSpecialties` | None | `Specialty[]` |
| `getHospitals` | None | `Hospital[]` |

**Các quy tắc:**

* Mặc định chỉ trả về các bác sĩ đang `ACTIVE`.
* Tìm kiếm không phân biệt chữ hoa/thường.
* Tìm kiếm áp dụng trên tên bác sĩ.
* Bộ lọc hỗ trợ Chuyên khoa (Specialty) và Cơ sở y tế (Hospital).
* `getDoctors` hỗ trợ phân trang (pagination).

### 4.3 Schedule

| Function | Input | Output |
| --- | --- | --- |
| `getDoctorSchedules` | `doctorId`, `startDate?`, `endDate?` | `Schedule[]` |
| `getScheduleById` | `scheduleId` | Schedule |
| `getAvailableSlots` | `scheduleId` | `AvailableSlot[]` |
| `getSlotById` | `slotId` | TimeSlot |

**AvailableSlot:**

```ts
interface AvailableSlot {
    slotId: string;
    startTime: string;
    endTime: string;
    capacity: number;
    bookedCount: number;
    remainingCapacity: number;
}

```

**Các quy tắc:**

* Mặc định loại trừ các lịch làm việc và khung giờ (slot) trong quá khứ.
* Lịch nghỉ (day-off) không thể chứa slot đặt khám.
* Sức chứa/chỗ trống được tính toán từ dữ liệu Appointment.
* `bookedCount` không lưu trữ trong `TimeSlot`.
* `TimeSlot` phải thuộc về một `Schedule` hợp lệ.

### 4.4 Appointment

#### `createAppointment`

* **Request:**

```ts
interface CreateAppointmentRequest {
    doctorId: string;
    scheduleId: string;
    slotId: string;
    reason: string;
}

```

* **Response:** `ApiResponse<Appointment>`
* **Các quy tắc:**
* ID bệnh nhân được lấy từ Session hiện tại.
* Bệnh nhân phải đã xác thực (đăng nhập).
* Bác sĩ phải tồn tại và đang ở trạng thái `ACTIVE`.
* Lịch làm việc phải tồn tại và không phải ngày nghỉ.
* Slot phải thuộc về Schedule đó.
* Slot phải còn sức chứa khả dụng.
* Lịch hẹn không được nằm trong quá khứ.
* Giới hạn đặt lịch trước trong vòng 7 ngày.
* Lý do khám (`reason`) phải hợp lệ.
* Sức chứa phải được kiểm tra lại trước khi đặt lịch.
* Lịch hẹn được tạo ở trạng thái `PENDING` và chuyển ngay sang `CONFIRMED`.
* Thông báo (Notification) được tạo sau khi đặt lịch thành công.



#### `cancelAppointment`

* **Request:**

```ts
interface CancelAppointmentRequest {
    appointmentId: string;
}

```

* **Response:** `ApiResponse<Appointment>`
* **Các quy tắc:**
* Bệnh nhân chỉ có thể hủy lịch hẹn của chính mình.
* Chỉ các lịch hẹn ở trạng thái `PENDING` hoặc `CONFIRMED` mới được hủy.
* Việc hủy phải diễn ra trước thời điểm khám ít nhất 24 giờ.
* Hủy lịch sẽ giải phóng sức chứa (capacity).
* Thông báo được tạo sau khi hủy lịch thành công.



#### `getAppointmentById`

* **Input:** `appointmentId`
* **Output:** `ApiResponse<Appointment>`
* Bệnh nhân phải là chủ sở hữu của lịch hẹn đó.

#### `getPatientAppointments`

* **Input:** `status?`, `page?`, `limit?`
* Bệnh nhân được lấy từ Session.
* **Output:** Appointment List + Pagination.

#### `getDoctorAppointments`

* **Input:** `doctorId`, `date?`, `status?`
* **Output:** Appointment List.

#### `rescheduleAppointmentDoctor`

* **Request:**

```ts
interface RescheduleAppointmentDoctorRequest {
    appointmentId: string;
}

```

* **Response:** `ApiResponse<Appointment>`
* **Các quy tắc:**
* Tìm một bác sĩ thay thế đang ở trạng thái `ACTIVE`.
* Ưu tiên cùng Chuyên khoa (Specialty).
* Bác sĩ thay thế phải có Schedule và Slot tương thích.
* Slot thay thế phải còn sức chứa khả dụng.
* Kiểm tra hợp lệ Slot thay thế trước khi cập nhật Appointment.
* Nếu không tìm thấy bác sĩ thay thế, trả về mã lỗi `ALTERNATIVE_DOCTOR_NOT_FOUND`.
* Nếu thành công, cập nhật Doctor, Hospital, Schedule và Slot.
* Tạo Notification sau khi đổi bác sĩ thành công.



### 4.5 Notification

| Function | Input | Output |
| --- | --- | --- |
| `getPatientNotifications` | `page?`, `limit?`, `isRead?` | Notification List + Pagination |
| `getNotificationById` | `notificationId` | Notification |
| `markNotificationAsRead` | `notificationId` | Notification |

**Các quy tắc:**

* Chỉ truy cập được các Notification của bệnh nhân hiện tại.
* Quyền sở hữu Notification phải được xác minh.
* `markNotificationAsRead` cập nhật `isRead` thành `true`.
* Cho phép đánh dấu đã đọc trên một Notification vốn đã được đọc trước đó.
* Notification được tạo sau khi Đặt lịch, Hủy lịch hoặc Đổi bác sĩ thành công.

---

## 5. Quy tắc nghiệp vụ (Business Rules)

### 5.1 Trạng thái lịch hẹn (Appointment Status)

```ts
type AppointmentStatus =
    | "PENDING"
    | "CONFIRMED"
    | "CANCELLED"
    | "COMPLETED"
    | "REJECTED";

```

**Các chuyển trạng thái được phép:**

* `PENDING` → `CONFIRMED`
* `PENDING` → `REJECTED`
* `PENDING` → `CANCELLED`
* `CONFIRMED` → `CANCELLED`
* `CONFIRMED` → `COMPLETED`

`CANCELLED`, `REJECTED` và `COMPLETED` là các trạng thái kết thúc (terminal states).

### 5.2 Sức chứa / Chỗ trống (Capacity)

| Trạng thái | Có chiếm chỗ (Occupies Capacity)? |
| --- | --- |
| `PENDING` | Có |
| `CONFIRMED` | Có |
| `CANCELLED` | Không |
| `REJECTED` | Không |
| `COMPLETED` | Không |

Sức chứa/chỗ trống được tính từ các bản ghi Appointment.

### 5.3 Đặt lịch (Booking)

* Yêu cầu đã xác thực (đăng nhập).
* Bác sĩ phải đang `ACTIVE`.
* Schedule phải hợp lệ.
* Schedule không được là ngày nghỉ.
* Slot phải thuộc về Schedule.
* Phải còn sức chứa khả dụng.
* Lịch hẹn không thể ở quá khứ.
* Thời hạn đặt lịch trước là 7 ngày.
* Lý do khám bắt buộc có và được kiểm tra hợp lệ.
* Sức chứa được kiểm tra lại trước khi đặt lịch.
* Đặt lịch thành công chuyển sang trạng thái `CONFIRMED`.
* Notification được tạo sau khi đặt lịch thành công.
* Bệnh nhân được phép đặt các lịch hẹn bị trùng khung giờ.

### 5.4 Hủy lịch (Cancellation)

* Yêu cầu đúng chủ sở hữu là bệnh nhân.
* Chỉ cho phép hủy khi ở trạng thái `PENDING` hoặc `CONFIRMED`.
* Phải hủy trước giờ khám ít nhất 24 giờ.
* Hủy lịch giải phóng sức chứa.
* Notification được tạo sau khi hủy lịch thành công.

### 5.5 Lịch làm việc và Khung giờ (Schedule and TimeSlot)

* Một bác sĩ không thể có hai lịch làm việc trong cùng một ngày.
* Không thể tạo Schedule ở quá khứ.
* Các Slot trong cùng một Schedule không được chồng lấn thời gian.
* Sức chứa (`capacity`) phải lớn hơn 0.
* Giờ bắt đầu phải trước giờ kết thúc.
* Slot phải thuộc về các Schedule hợp lệ.
* Schedule là ngày nghỉ không thể chứa slot đặt khám.

### 5.6 Đổi bác sĩ (Doctor Replacement)

* Bác sĩ thay thế phải đang `ACTIVE`.
* Ưu tiên cùng Specialty.
* Schedule và Slot phải khớp với thời điểm của lịch hẹn gốc.
* Slot phải còn sức chứa.
* Kiểm tra hợp lệ trước khi cập nhật.
* Nếu đổi bác sĩ thất bại thì không sửa đổi Appointment gốc.
* Đổi bác sĩ thành công sẽ tạo Notification.

### 5.7 Tính nhất quán dữ liệu (Data Consistency)

* Các ID phải duy nhất.
* Appointment phải tham chiếu tới Patient, Doctor, Hospital, Schedule và Slot hợp lệ.
* Schedule phải thuộc về Doctor được gán.
* Slot phải thuộc về Schedule.
* Hospital phải khớp với Doctor được gán.
* Không được vượt quá sức chứa.
* `createdAt` là bất biến (immutable).
* Lỗi khi tạo/gửi Notification không làm vô hiệu hóa Appointment.
* Các thao tác thất bại không được trả về trạng thái thành công (`success: true`).

---

## 6. Phụ thuộc giữa các API (API Dependency)

* **Auth** cung cấp ngữ cảnh Session và Patient.
* **Doctor** cung cấp thông tin Doctor.
* **Schedule** cung cấp thông tin Schedule và TimeSlot.
* **Appointment** phụ thuộc vào Auth, Doctor và Schedule.
* **Notification** được tạo ra từ các sự kiện Appointment thành công.

---

## 7. Các luồng API (API Flows)

1. **Đăng ký:** Yêu cầu OTP → Xác thực OTP → Đăng ký.
2. **Đăng nhập:** Kiểm tra thông tin đăng nhập → Tạo Session.
3. **Khám phá Bác sĩ:** Danh sách → Tìm kiếm / Lọc → Chi tiết.
4. **Khám phá Lịch khám:** Bác sĩ → Schedule → Slot.
5. **Đặt lịch:** Session → Doctor → Schedule → Slot → Lý do → Kiểm tra → Xác nhận → Thông báo.
6. **Hủy lịch:** Kiểm tra quyền sở hữu → Kiểm tra trạng thái → Kiểm tra thời gian → Hủy → Thông báo.
7. **Đổi bác sĩ:** Tìm bác sĩ → Kiểm tra Schedule → Kiểm tra Sức chứa → Cập nhật → Thông báo.
8. **Thông báo:** Tạo → Xử lý → Truy xuất → Đánh dấu đã đọc.

---

## 8. Mốc triển khai chuẩn (Implementation Baseline)

Thứ tự triển khai:

1. Foundation (Nền tảng)
2. Auth
3. Doctor
4. Schedule
5. Appointment
6. Notification
7. Integration and Testing (Tích hợp và Kiểm thử)

Tài liệu này là baseline thiết kế API chính thức cho giai đoạn triển khai. Mọi thay đổi về API Contracts, Models, Business Rules hoặc API Flow cần được xem xét trước khi triển khai để tránh lệch pha giữa các tầng UI, API và Service.

**Chốt Thiết Kế API (API Design Finalization): HOÀN TẤT.**

