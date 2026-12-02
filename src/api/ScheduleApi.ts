import type { ApiResponse } from "./common/ApiResponse.js";
import type { AvailableSlot, Schedule, TimeSlot } from "../models/entities.js";
import { scheduleService } from "./context.js";
export function getDoctorSchedules(doctorId: string, startDate?: string, endDate?: string): ApiResponse<Schedule[]> { return scheduleService.getDoctorSchedules(doctorId, startDate, endDate); }
export function getScheduleById(scheduleId: string): ApiResponse<Schedule> { return scheduleService.getScheduleById(scheduleId); }
export function getAvailableSlots(scheduleId: string): ApiResponse<AvailableSlot[]> { return scheduleService.getAvailableSlots(scheduleId); }
export function getSlotById(slotId: string): ApiResponse<TimeSlot> { return scheduleService.getSlotById(slotId); }
