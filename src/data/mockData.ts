import type { Appointment, Doctor, Hospital, Notification, Patient, Schedule, Specialty, TimeSlot } from "../models/entities.js";

export const specialties: Specialty[] = [
  { id: "sp-cardio", name: "Cardiology" }, { id: "sp-neuro", name: "Neurology" },
  { id: "sp-pedia", name: "Pediatrics" }, { id: "sp-general", name: "General Medicine" },
];
export const hospitals: Hospital[] = [
  { id: "h-central", name: "MediCare Central", address: "100 Central Avenue" },
  { id: "h-west", name: "MediCare West", address: "25 West Road" },
];
export const doctors: Doctor[] = [
  { id: "doc-1", fullName: "Dr. Anna Nguyen", specialtyId: "sp-cardio", hospitalId: "h-central", status: "ACTIVE", phone: "0901000001", email: "anna@medicare.test", qualification: "MD, Cardiology", experience: 12, consultationFee: 500000, description: "Experienced cardiologist." },
  { id: "doc-2", fullName: "Dr. Ben Tran", specialtyId: "sp-cardio", hospitalId: "h-west", status: "ACTIVE", phone: "0901000002", email: "ben@medicare.test", qualification: "MD, Cardiology", experience: 9, consultationFee: 450000, description: "Cardiology specialist." },
  { id: "doc-3", fullName: "Dr. Carla Le", specialtyId: "sp-neuro", hospitalId: "h-central", status: "ACTIVE", phone: "0901000003", email: "carla@medicare.test", qualification: "MD, Neurology", experience: 15, consultationFee: 550000, description: "Neurology specialist." },
  { id: "doc-4", fullName: "Dr. David Pham", specialtyId: "sp-pedia", hospitalId: "h-west", status: "INACTIVE", phone: "0901000004", email: "david@medicare.test", qualification: "MD, Pediatrics", experience: 7, consultationFee: 400000, description: "Pediatrics specialist." },
];
export const patients: Patient[] = [];
export const schedules: Schedule[] = [];
export const slots: TimeSlot[] = [];
export const appointments: Appointment[] = [];
export const notifications: Notification[] = [];

const today = new Date();
for (let d = 0; d <= 14; d++) {
  const date = new Date(today); date.setUTCDate(today.getUTCDate() + d);
  const dateOnly = date.toISOString().slice(0, 10);
  for (const doctor of doctors.filter(x => x.status === "ACTIVE")) {
    const scheduleId = `sch-${doctor.id}-${dateOnly}`;
    schedules.push({ id: scheduleId, doctorId: doctor.id, date: dateOnly, isDayOff: d === 7 });
    if (d !== 7) {
      slots.push(
        { id: `slot-${scheduleId}-a`, scheduleId, startTime: "09:00", endTime: "09:30", capacity: 2 },
        { id: `slot-${scheduleId}-b`, scheduleId, startTime: "10:00", endTime: "10:30", capacity: 2 },
        { id: `slot-${scheduleId}-c`, scheduleId, startTime: "14:00", endTime: "14:30", capacity: 1 },
      );
    }
  }
}
