import type { ApiResponse } from "../api/common/ApiResponse.js";
import { ErrorCode } from "../api/common/ErrorCode.js";
import type { Appointment, AppointmentStatus, Notification, Pagination } from "../models/entities.js";
import { AppointmentRepository, DoctorRepository, NotificationRepository, ScheduleRepository } from "../repositories/repositories.js";
import { combineDateTime, nowIso, paginate, uid } from "../utils/common.js";
import type { AuthService } from "./AuthService.js";

export interface CreateAppointmentRequest { doctorId: string; scheduleId: string; slotId: string; reason: string; }

export class AppointmentService {
  constructor(private auth: AuthService, private appointments = new AppointmentRepository(),
    private doctors = new DoctorRepository(), private schedules = new ScheduleRepository(), private notifications = new NotificationRepository()) {}

  private currentPatientOrError(): ApiResponse<never> | null { return this.auth.getCurrentPatient().success ? null : { success: false, error: { code: ErrorCode.UNAUTHORIZED, message: "Authentication is required." } }; }
  private createNotification(patientId: string, appointmentId: string, type: Notification["type"], title: string, message: string): void {
    try {
      if (this.notifications.findByAppointmentAndType(patientId, appointmentId, type)) return;
      this.notifications.create({ id: uid("notification"), patientId, appointmentId, type, channel: "IN_APP", status: "SENT", title, message, isRead: false, createdAt: nowIso() });
    } catch { /* Notification failure must not invalidate appointment success. */ }
  }
  private validTransition(from: AppointmentStatus, to: AppointmentStatus): boolean {
    return (from === "PENDING" && ["CONFIRMED", "REJECTED", "CANCELLED"].includes(to)) ||
      (from === "CONFIRMED" && ["CANCELLED", "COMPLETED"].includes(to));
  }

  create(request: CreateAppointmentRequest): ApiResponse<Appointment> {
    const authError = this.currentPatientOrError(); if (authError) return authError;
    const patient = this.auth.getCurrentPatient(); if (!patient.success) return patient;
    if (!request.reason?.trim()) return { success: false, error: { code: ErrorCode.VALIDATION_ERROR, message: "Reason is required." } };
    const doctor = this.doctors.findById(request.doctorId); if (!doctor || doctor.status !== "ACTIVE") return { success: false, error: { code: ErrorCode.NOT_FOUND, message: "Active doctor not found." } };
    const schedule = this.schedules.findById(request.scheduleId); if (!schedule || schedule.doctorId !== doctor.id || schedule.isDayOff) return { success: false, error: { code: ErrorCode.NOT_FOUND, message: "Valid working schedule not found." } };
    const slot = this.schedules.findSlotById(request.slotId); if (!slot || slot.scheduleId !== schedule.id) return { success: false, error: { code: ErrorCode.NOT_FOUND, message: "Slot does not belong to the schedule." } };
    const appointmentTime = combineDateTime(schedule.date, slot.startTime).getTime();
    const now = Date.now(); const horizon = now + 7 * 24 * 60 * 60 * 1000;
    if (appointmentTime <= now) return { success: false, error: { code: ErrorCode.VALIDATION_ERROR, message: "Appointment cannot be in the past." } };
    if (appointmentTime > horizon) return { success: false, error: { code: ErrorCode.VALIDATION_ERROR, message: "Appointment exceeds the 7-day booking horizon." } };
    if (this.appointments.countOccupied(slot.id) >= slot.capacity) return { success: false, error: { code: ErrorCode.CONFLICT, message: "Slot capacity is full." } };
    const appointment: Appointment = { id: uid("appointment"), patientId: patient.data.id, doctorId: doctor.id,
      hospitalId: doctor.hospitalId, scheduleId: schedule.id, slotId: slot.id, reason: request.reason.trim(), status: "CONFIRMED", createdAt: nowIso() };
    this.appointments.create(appointment);
    this.createNotification(patient.data.id, appointment.id, "APPOINTMENT_CREATED", "Appointment confirmed", `Appointment with ${doctor.fullName} on ${schedule.date} at ${slot.startTime}.`);
    return { success: true, data: appointment };
  }

  cancel(appointmentId: string): ApiResponse<Appointment> {
    const current = this.auth.getCurrentPatient(); if (!current.success) return current;
    const appointment = this.appointments.findById(appointmentId); if (!appointment) return { success: false, error: { code: ErrorCode.NOT_FOUND, message: "Appointment not found." } };
    if (appointment.patientId !== current.data.id) return { success: false, error: { code: ErrorCode.FORBIDDEN, message: "You can only cancel your own appointment." } };
    if (appointment.status !== "PENDING" && appointment.status !== "CONFIRMED") return { success: false, error: { code: ErrorCode.CONFLICT, message: "Appointment status cannot be cancelled." } };
    const schedule = this.schedules.findById(appointment.scheduleId); const slot = this.schedules.findSlotById(appointment.slotId);
    if (!schedule || !slot) return { success: false, error: { code: ErrorCode.INTERNAL_ERROR, message: "Appointment references invalid schedule data." } };
    if (combineDateTime(schedule.date, slot.startTime).getTime() - Date.now() < 24 * 60 * 60 * 1000) return { success: false, error: { code: ErrorCode.CONFLICT, message: "Cancellation requires at least 24 hours notice." } };
    const cancelled: Appointment = { ...appointment, status: "CANCELLED" }; this.appointments.update(cancelled);
    this.createNotification(current.data.id, appointment.id, "APPOINTMENT_CANCELLED", "Appointment cancelled", `Your appointment on ${schedule.date} at ${slot.startTime} was cancelled.`);
    return { success: true, data: cancelled };
  }

  getById(id: string): ApiResponse<Appointment> { const current = this.auth.getCurrentPatient(); if (!current.success) return current;
    const a = this.appointments.findById(id); if (!a) return { success: false, error: { code: ErrorCode.NOT_FOUND, message: "Appointment not found." } };
    return a.patientId === current.data.id ? { success: true, data: a } : { success: false, error: { code: ErrorCode.FORBIDDEN, message: "You can only access your own appointments." } };
  }
  getPatientAppointments(status?: AppointmentStatus, page = 1, limit = 10): ApiResponse<Pagination<Appointment>> { const current = this.auth.getCurrentPatient(); if (!current.success) return current;
    const items = this.appointments.findByPatient(current.data.id).filter(a => !status || a.status === status).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
    return { success: true, data: paginate(items, page, limit) }; }
  getDoctorAppointments(doctorId: string, date?: string, status?: AppointmentStatus): ApiResponse<Appointment[]> { const items = this.appointments.findByDoctor(doctorId).filter(a => {
    if (!date) return !status || a.status === status;
    const schedule = this.schedules.findById(a.scheduleId); return schedule?.date === date && (!status || a.status === status);
  }); return { success: true, data: items }; }

  rescheduleDoctor(appointmentId: string): ApiResponse<Appointment> {
    const current = this.auth.getCurrentPatient(); if (!current.success) return current;
    const appointment = this.appointments.findById(appointmentId); if (!appointment) return { success: false, error: { code: ErrorCode.NOT_FOUND, message: "Appointment not found." } };
    if (appointment.patientId !== current.data.id) return { success: false, error: { code: ErrorCode.FORBIDDEN, message: "You can only reschedule your own appointment." } };
    if (appointment.status === "CANCELLED" || appointment.status === "COMPLETED" || appointment.status === "REJECTED") return { success: false, error: { code: ErrorCode.CONFLICT, message: "Terminal appointments cannot be rescheduled." } };
    const originalSchedule = this.schedules.findById(appointment.scheduleId); const originalSlot = this.schedules.findSlotById(appointment.slotId);
    if (!originalSchedule || !originalSlot) return { success: false, error: { code: ErrorCode.INTERNAL_ERROR, message: "Invalid original appointment schedule." } };
    const originalDoctor = this.doctors.findById(appointment.doctorId);
    const active = this.doctors.findAll().filter(d => d.id !== appointment.doctorId);
    const candidates = [...active.filter(d => d.specialtyId === originalDoctor?.specialtyId), ...active.filter(d => d.specialtyId !== originalDoctor?.specialtyId)];
    for (const doctor of candidates) {
      const schedule = this.schedules.findByDoctor(doctor.id).find(s => s.date === originalSchedule.date && !s.isDayOff);
      if (!schedule) continue;
      const compatible = this.schedules.findSlots(schedule.id).find(slot => slot.startTime === originalSlot.startTime && slot.endTime === originalSlot.endTime);
      if (!compatible || this.appointments.countOccupied(compatible.id) >= compatible.capacity) continue;
      const replaced: Appointment = { ...appointment, doctorId: doctor.id, hospitalId: doctor.hospitalId, scheduleId: schedule.id, slotId: compatible.id };
      this.appointments.update(replaced);
      this.createNotification(appointment.patientId, appointment.id, "DOCTOR_RESCHEDULED", "Doctor changed", `Your appointment is now with ${doctor.fullName} on ${schedule.date} at ${compatible.startTime}.`);
      return { success: true, data: replaced };
    }
    return { success: false, error: { code: ErrorCode.ALTERNATIVE_DOCTOR_NOT_FOUND, message: "No compatible active alternative doctor was found." } };
  }

  setStatusForTesting(id: string, status: AppointmentStatus): ApiResponse<Appointment> { const a = this.appointments.findById(id); if (!a) return { success:false,error:{code:ErrorCode.NOT_FOUND,message:"Appointment not found."}}; if (!this.validTransition(a.status,status)) return {success:false,error:{code:ErrorCode.CONFLICT,message:"Invalid appointment status transition."}}; const updated={...a,status}; this.appointments.update(updated); return {success:true,data:updated}; }
}
