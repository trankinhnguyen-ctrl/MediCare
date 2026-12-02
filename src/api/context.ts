import { AuthService } from "../services/AuthService.js";
import { DoctorService } from "../services/DoctorService.js";
import { ScheduleService } from "../services/ScheduleService.js";
import { AppointmentService } from "../services/AppointmentService.js";
import { NotificationService } from "../services/NotificationService.js";

export const authService = new AuthService();
export const doctorService = new DoctorService();
export const scheduleService = new ScheduleService();
export const appointmentService = new AppointmentService(authService);
export const notificationService = new NotificationService(authService);
