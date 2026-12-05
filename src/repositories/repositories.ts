import * as db from "../data/mockData.js";
import type { Appointment, Doctor, Hospital, Notification, Patient, Schedule, Specialty, TimeSlot } from "../models/entities.js";

export class PatientRepository {
  findByPhone(phone: string): Patient | undefined { return db.patients.find(x => x.phone === phone); }
  findByEmail(email: string): Patient | undefined { return db.patients.find(x => x.email?.trim().toLowerCase() === email); }
  findById(id: string): Patient | undefined { return db.patients.find(x => x.id === id); }
  create(patient: Patient): Patient { db.patients.push(patient); return patient; }
}
export class DoctorRepository {
  findAll(): Doctor[] { return db.doctors.filter(x => x.status === "ACTIVE"); }
  findById(id: string): Doctor | undefined { return db.doctors.find(x => x.id === id); }
  search(keyword: string): Doctor[] { const k = keyword.trim().toLowerCase(); return k ? this.findAll().filter(x => x.fullName.toLowerCase().includes(k)) : []; }
  filter(specialtyId?: string, hospitalId?: string): Doctor[] { return this.findAll().filter(x => (!specialtyId || x.specialtyId === specialtyId) && (!hospitalId || x.hospitalId === hospitalId)); }
}
export class ScheduleRepository {
  findByDoctor(doctorId: string): Schedule[] { return db.schedules.filter(x => x.doctorId === doctorId); }
  findById(id: string): Schedule | undefined { return db.schedules.find(x => x.id === id); }
  findSlots(scheduleId: string): TimeSlot[] { return db.slots.filter(x => x.scheduleId === scheduleId); }
  findSlotById(id: string): TimeSlot | undefined { return db.slots.find(x => x.id === id); }
}
export class AppointmentRepository {
  findById(id: string): Appointment | undefined { return db.appointments.find(x => x.id === id); }
  findByPatient(patientId: string): Appointment[] { return db.appointments.filter(x => x.patientId === patientId); }
  findByDoctor(doctorId: string): Appointment[] { return db.appointments.filter(x => x.doctorId === doctorId); }
  countOccupied(slotId: string): number { return db.appointments.filter(x => x.slotId === slotId && (x.status === "PENDING" || x.status === "CONFIRMED")).length; }
  create(appointment: Appointment): Appointment { db.appointments.push(appointment); return appointment; }
  update(appointment: Appointment): Appointment { const i = db.appointments.findIndex(x => x.id === appointment.id); if (i >= 0) db.appointments[i] = appointment; return appointment; }
}
export class NotificationRepository {
  findByPatient(patientId: string): Notification[] { return db.notifications.filter(x => x.patientId === patientId); }
  findById(id: string): Notification | undefined { return db.notifications.find(x => x.id === id); }
  create(notification: Notification): Notification { db.notifications.push(notification); return notification; }
  update(notification: Notification): Notification { const i = db.notifications.findIndex(x => x.id === notification.id); if (i >= 0) db.notifications[i] = notification; return notification; }
  findByAppointmentAndType(patientId: string, appointmentId: string, type: Notification["type"]): Notification | undefined {
    return db.notifications.find(x => x.patientId === patientId && x.appointmentId === appointmentId && x.type === type);
  }
}
export class CatalogRepository {
  getSpecialties(): Specialty[] { return db.specialties; }
  getHospitals(): Hospital[] { return db.hospitals; }
}
