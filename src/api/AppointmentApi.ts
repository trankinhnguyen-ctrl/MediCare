import type { ApiResponse } from "./common/ApiResponse.js";
import type { Appointment, AppointmentStatus, Pagination } from "../models/entities.js";
import { appointmentService } from "./context.js";
import type { CreateAppointmentRequest } from "../services/AppointmentService.js";
export function createAppointment(request: CreateAppointmentRequest): ApiResponse<Appointment> { return appointmentService.create(request); }
export function cancelAppointment(request: { appointmentId: string }): ApiResponse<Appointment> { return appointmentService.cancel(request.appointmentId); }
export function getAppointmentById(appointmentId: string): ApiResponse<Appointment> { return appointmentService.getById(appointmentId); }
export function getPatientAppointments(status?: AppointmentStatus, page?: number, limit?: number): ApiResponse<Pagination<Appointment>> { return appointmentService.getPatientAppointments(status, page, limit); }
export function getDoctorAppointments(doctorId: string, date?: string, status?: AppointmentStatus): ApiResponse<Appointment[]> { return appointmentService.getDoctorAppointments(doctorId, date, status); }
export function rescheduleAppointmentDoctor(request: { appointmentId: string }): ApiResponse<Appointment> { return appointmentService.rescheduleDoctor(request.appointmentId); }
