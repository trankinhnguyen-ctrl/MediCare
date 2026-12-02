import type { ApiResponse } from "../api/common/ApiResponse.js";
import { ErrorCode } from "../api/common/ErrorCode.js";
import type { AvailableSlot, Schedule, TimeSlot } from "../models/entities.js";
import { AppointmentRepository, ScheduleRepository } from "../repositories/repositories.js";
import { combineDateTime, isValidDateOnly } from "../utils/common.js";
import { failure } from "../utils/common.js";

export class ScheduleService {
  constructor(private schedules = new ScheduleRepository(), private appointments = new AppointmentRepository()) {}
  getDoctorSchedules(doctorId: string, startDate?: string, endDate?: string): ApiResponse<Schedule[]> {
    if (startDate && !isValidDateOnly(startDate)) return failure(ErrorCode.VALIDATION_ERROR, "Invalid start date.");
    if (endDate && !isValidDateOnly(endDate)) return failure(ErrorCode.VALIDATION_ERROR, "Invalid end date.");
    const today = new Date(Date.now()).toISOString().slice(0, 10);
    const result = this.schedules.findByDoctor(doctorId).filter(s => s.date >= today && (!startDate || s.date >= startDate) && (!endDate || s.date <= endDate));
    return { success: true, data: result };
  }
  getScheduleById(scheduleId: string): ApiResponse<Schedule> { const s = this.schedules.findById(scheduleId); return s ? { success: true, data: s } : failure(ErrorCode.NOT_FOUND, "Schedule not found."); }
  getAvailableSlots(scheduleId: string): ApiResponse<AvailableSlot[]> {
    const schedule = this.schedules.findById(scheduleId); if (!schedule) return failure(ErrorCode.NOT_FOUND, "Schedule not found.");
    if (schedule.isDayOff) return { success: true, data: [] };
    const now = Date.now();
    const result = this.schedules.findSlots(scheduleId).flatMap(slot => {
      const start = combineDateTime(schedule.date, slot.startTime).getTime();
      if (start <= now) return [];
      const bookedCount = this.appointments.countOccupied(slot.id);
      const remainingCapacity = slot.capacity - bookedCount;
      return remainingCapacity > 0 ? [{ slotId: slot.id, startTime: slot.startTime, endTime: slot.endTime, capacity: slot.capacity, bookedCount, remainingCapacity }] : [];
    });
    return { success: true, data: result };
  }
  getSlotById(slotId: string): ApiResponse<TimeSlot> { const s = this.schedules.findSlotById(slotId); return s ? { success: true, data: s } : failure(ErrorCode.NOT_FOUND, "Slot not found."); }
}
