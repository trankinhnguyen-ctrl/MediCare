export type Gender = "MALE" | "FEMALE" | "OTHER";
export type DoctorStatus = "ACTIVE" | "INACTIVE";
export type AppointmentStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "COMPLETED" | "REJECTED";
export type NotificationChannel = "IN_APP" | "EMAIL" | "SMS";
export type NotificationStatus = "PENDING" | "SENT" | "FAILED";

export interface Patient {
  id: string; fullName: string; phone: string; email?: string;
  password: string; dob: string; gender: Gender; createdAt: string;
}
export interface PatientResponse {
  id: string; fullName: string; phone: string; email?: string;
  dob: string; gender: Gender; createdAt: string;
}
export interface Specialty { id: string; name: string; description?: string; }
export interface Hospital { id: string; name: string; address: string; }
export interface Doctor {
  id: string; fullName: string; specialtyId: string; hospitalId: string;
  status: DoctorStatus; phone: string; email?: string;
  avatar?: string; qualification: string; experience: number;
  consultationFee: number; description: string;
}
export interface Schedule { id: string; doctorId: string; date: string; isDayOff: boolean; }
export interface TimeSlot { id: string; scheduleId: string; startTime: string; endTime: string; capacity: number; }
export interface Appointment {
  id: string; patientId: string; doctorId: string; hospitalId: string;
  scheduleId: string; slotId: string; reason: string; status: AppointmentStatus;
  createdAt: string;
}
export interface Notification {
  id: string; patientId: string; appointmentId: string;
  type: "APPOINTMENT_CREATED" | "APPOINTMENT_CANCELLED" | "DOCTOR_RESCHEDULED";
  channel: NotificationChannel; status: NotificationStatus;
  title: string; message: string; isRead: boolean; createdAt: string;
}
export interface Session { patientId: string; createdAt: string; }
export interface OTPChallenge { phone: string; code: string; expiresAt: number; verified: boolean; used: boolean; }
export interface Pagination<T> { items: T[]; page: number; limit: number; total: number; }
export interface AvailableSlot {
  slotId: string; startTime: string; endTime: string; capacity: number;
  bookedCount: number; remainingCapacity: number;
}
