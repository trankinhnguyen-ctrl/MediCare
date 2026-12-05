import assert from "node:assert/strict";
import { test } from "node:test";
import { AuthService } from "../services/AuthService.js";
import { AppointmentService } from "../services/AppointmentService.js";
import { ScheduleService } from "../services/ScheduleService.js";
import { DoctorService } from "../services/DoctorService.js";
import { NotificationService } from "../services/NotificationService.js";
import { AppointmentRepository, NotificationRepository } from "../repositories/repositories.js";
import { uid, nowIso } from "../utils/common.js";
import * as db from "../data/mockData.js";
import { authService } from "../api/context.js";
import { registerPatient, requestOTP, verifyOTP, loginPatient } from "../api/AuthApi.js";

function registerAndLogin(phone = "0912345678", email?: string) {
  const auth = new AuthService();
  const otpRequest = auth.requestOTP(phone);
  assert.equal(otpRequest.success, true);
  const otp = auth.getOTPDebugCode(phone);
  assert.ok(otp);
  assert.equal(auth.verifyOTP(phone, otp).success, true);
  const patient = auth.register({ fullName: "Test Patient", phone, email, password: "secret123", dob: "1990-01-01", gender: "OTHER" });
  assert.equal(patient.success, true);
  assert.equal(auth.login(phone, "secret123").success, true);
  return { auth, patient };
}

function futureSlot(): { scheduleId: string; slotId: string; date: string; startTime: string } | undefined {
  const scheduleService = new ScheduleService();
  const doctorSchedules = scheduleService.getDoctorSchedules("doc-1");
  if (!doctorSchedules.success) return undefined;
  for (const schedule of doctorSchedules.data) {
    if (schedule.isDayOff) continue;
    const slots = scheduleService.getAvailableSlots(schedule.id);
    if (slots.success && slots.data.length) {
      return { scheduleId: schedule.id, slotId: slots.data[0].slotId, date: schedule.date, startTime: slots.data[0].startTime };
    }
  }
  return undefined;
}

test("OTP expires and cannot be reused after verification", () => {
  let clock = 1000000;
  const auth = new AuthService(undefined, () => clock);
  assert.equal(auth.requestOTP("0911111111").success, true);
  const otp = auth.getOTPDebugCode("0911111111"); assert.ok(otp);
  clock += 5 * 60 * 1000 + 1;
  assert.equal(auth.verifyOTP("0911111111", otp).success, false);

  const auth2 = new AuthService();
  assert.equal(auth2.requestOTP("0912222222").success, true);
  const otp2 = auth2.getOTPDebugCode("0912222222"); assert.ok(otp2);
  assert.equal(auth2.verifyOTP("0912222222", otp2).success, true);
  assert.equal(auth2.verifyOTP("0912222222", otp2).success, false);
});

test("duplicate phone is rejected before OTP and after registration", () => {
  const auth = new AuthService();
  assert.equal(auth.requestOTP("0913333333").success, true);
  const otp = auth.getOTPDebugCode("0913333333"); assert.ok(otp);
  auth.verifyOTP("0913333333", otp);
  assert.equal(auth.register({ fullName: "Patient One", phone: "0913333333", password: "secret123", dob: "1990-01-01", gender: "MALE" }).success, true);
  assert.equal(auth.requestOTP("0913333333").success, false);
});

test("email is optional and invalid supplied email is rejected", () => {
  const auth = new AuthService();
  auth.requestOTP("0914444444"); const otp = auth.getOTPDebugCode("0914444444"); assert.ok(otp); auth.verifyOTP("0914444444", otp);
  assert.equal(auth.register({ fullName: "No Email", phone: "0914444444", password: "secret123", dob: "1990-01-01", gender: "OTHER" }).success, true);

  const auth2 = new AuthService();
  auth2.requestOTP("0915555555"); const otp2 = auth2.getOTPDebugCode("0915555555"); assert.ok(otp2); auth2.verifyOTP("0915555555", otp2);
  assert.equal(auth2.register({ fullName: "Bad Email", phone: "0915555555", email: "invalid", password: "secret123", dob: "1990-01-01", gender: "OTHER" }).success, false);
});

test("doctor search trims whitespace and remains case-insensitive", () => {
  const doctors = new DoctorService();
  const search = doctors.searchDoctors("  anna  ");
  assert.equal(search.success, true); if (search.success) assert.equal(search.data.length, 1);
  assert.equal(doctors.searchDoctors("   ").success, true);
  assert.equal(doctors.getDoctorById("doc-4").success, false);
});

test("booking rejects full slots, day-off schedules, and beyond 7 days", () => {
  const { auth } = registerAndLogin("0916666666");
  const appointmentService = new AppointmentService(auth);
  const schedules = new ScheduleService();

  const dayOffResult = schedules.getDoctorSchedules("doc-1");
  const dayOff = dayOffResult.success ? dayOffResult.data.find(s => s.isDayOff) : undefined;
  assert.ok(dayOff);
  assert.equal(appointmentService.create({ doctorId: "doc-1", scheduleId: dayOff!.id, slotId: "missing", reason: "Day off" }).success, false);

  const farSchedules = schedules.getDoctorSchedules("doc-1"); assert.ok(farSchedules.success);
  const far = farSchedules.data.filter(s => !s.isDayOff).sort((a,b) => b.date.localeCompare(a.date))[0];
  const farSlots = schedules.getAvailableSlots(far.id); assert.ok(farSlots.success);
  if (farSlots.data.length) assert.equal(appointmentService.create({ doctorId: "doc-1", scheduleId: far.id, slotId: farSlots.data[0].slotId, reason: "Too far" }).success, false);

  const slot = futureSlot(); assert.ok(slot);
  const capacitySlots = schedules.getAvailableSlots(slot!.scheduleId);
  assert.ok(capacitySlots.success);
  let capacitySlot: import("../models/entities.js").AvailableSlot | undefined;
  let capacityScheduleId: string | undefined;
  const allSchedules = schedules.getDoctorSchedules("doc-1"); assert.ok(allSchedules.success);
  if (allSchedules.success) {
    for (const candidate of allSchedules.data) {
      if (candidate.isDayOff) continue;
      const available = schedules.getAvailableSlots(candidate.id);
      if (available.success) {
        capacitySlot = available.data.find(s => s.capacity >= 2 && s.remainingCapacity >= 2);
        if (capacitySlot) { capacityScheduleId = candidate.id; break; }
      }
    }
  }
  assert.ok(capacitySlot);
  assert.ok(capacityScheduleId);
  assert.equal(appointmentService.create({ doctorId: "doc-1", scheduleId: capacityScheduleId!, slotId: capacitySlot!.slotId, reason: "One" }).success, true);
  assert.equal(appointmentService.create({ doctorId: "doc-1", scheduleId: capacityScheduleId!, slotId: capacitySlot!.slotId, reason: "Two" }).success, true);
  assert.equal(appointmentService.create({ doctorId: "doc-1", scheduleId: capacityScheduleId!, slotId: capacitySlot!.slotId, reason: "Three" }).success, false);
});

test("cancellation outside 24 hours succeeds and inside 24 hours fails", () => {
  const { auth, patient } = registerAndLogin("0917777777");
  assert.ok(patient.success);
  const appointmentService = new AppointmentService(auth);

  const scheduleService = new ScheduleService();
  const schedules = scheduleService.getDoctorSchedules("doc-1"); assert.ok(schedules.success);
  let outsideScheduleId: string | undefined;
  let outsideSlotId: string | undefined;
  if (schedules.success) {
    const minimumDate = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0,10);
    for (const candidate of schedules.data) {
      if (candidate.isDayOff || candidate.date < minimumDate) continue;
      const available = scheduleService.getAvailableSlots(candidate.id);
      if (available.success && available.data.length) {
        outsideScheduleId = candidate.id;
        outsideSlotId = available.data[0].slotId;
        break;
      }
    }
  }
  assert.ok(outsideScheduleId); assert.ok(outsideSlotId);
  const outside = appointmentService.create({ doctorId: "doc-1", scheduleId: outsideScheduleId!, slotId: outsideSlotId!, reason: "Outside" });
  assert.equal(outside.success, true);
  if (outside.success) assert.equal(appointmentService.cancel(outside.data.id).success, true);

  if (schedules.success) {
    const nearSchedule = schedules.data.find(s => !s.isDayOff);
    assert.ok(nearSchedule);
    const nearSlot = db.slots.find(s => s.scheduleId === nearSchedule!.id);
    assert.ok(nearSlot);
    const nearTime = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString().slice(11,16);
    nearSchedule!.date = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString().slice(0,10);
    nearSlot!.startTime = nearTime;
    nearSlot!.endTime = new Date(Date.now() + 12 * 60 * 60 * 1000 + 30 * 60 * 1000).toISOString().slice(11,16);
    const appointment = { id: uid("appointment"), patientId: patient.data.id, doctorId: "doc-1", hospitalId: "h-central", scheduleId: nearSchedule!.id, slotId: nearSlot!.id, reason: "Near", status: "CONFIRMED" as const, createdAt: nowIso() };
    new AppointmentRepository().create(appointment);
    assert.equal(appointmentService.cancel(appointment.id).success, false);
  }
});

test("notifications are idempotent and mark-as-read is repeatable", () => {
  const { auth } = registerAndLogin("0918888888");
  const appointmentService = new AppointmentService(auth);
  const notifications = new NotificationService(auth);
  const slot = futureSlot(); assert.ok(slot);
  const created = appointmentService.create({ doctorId: "doc-1", scheduleId: slot!.scheduleId, slotId: slot!.slotId, reason: "Notification test" });
  assert.equal(created.success, true);
  if (created.success) {
    appointmentService.create({ doctorId: "doc-1", scheduleId: slot!.scheduleId, slotId: slot!.slotId, reason: "Second notification test" });
    const result = notifications.getPatientNotifications(); assert.ok(result.success);
    const matching = result.data.items.filter(n => n.appointmentId === created.data.id);
    assert.equal(matching.length, 1);
    const read = notifications.markAsRead(matching[0].id); assert.equal(read.success, true);
    assert.equal(notifications.markAsRead(matching[0].id).success, true);
  }
});

test("invalid status transitions and terminal states are rejected", () => {
  const { auth } = registerAndLogin("0919999999");
  const appointmentService = new AppointmentService(auth);
  const slot = futureSlot(); assert.ok(slot);
  const created = appointmentService.create({ doctorId: "doc-1", scheduleId: slot!.scheduleId, slotId: slot!.slotId, reason: "Status test" });
  assert.equal(created.success, true);
  if (created.success) {
    assert.equal(appointmentService.setStatusForTesting(created.data.id, "CANCELLED").success, true);
    assert.equal(appointmentService.setStatusForTesting(created.data.id, "COMPLETED").success, false);
  }
});

test("doctor replacement requires ownership and rejects terminal appointments", () => {
  const owner = registerAndLogin("0920000000");
  const appointmentService = new AppointmentService(owner.auth);
  const slot = futureSlot(); assert.ok(slot);
  const created = appointmentService.create({ doctorId: "doc-1", scheduleId: slot!.scheduleId, slotId: slot!.slotId, reason: "Replacement authorization" });
  assert.equal(created.success, true);
  if (created.success) {
    owner.auth.logout();
    assert.equal(appointmentService.rescheduleDoctor(created.data.id).success, false);
    owner.auth.login("0920000000", "secret123");
    assert.equal(appointmentService.rescheduleDoctor(created.data.id).success, true);
    assert.equal(appointmentService.rescheduleDoctor(created.data.id).success, true);
  }

  const terminal = registerAndLogin("0921111111");
  const terminalAppointments = new AppointmentService(terminal.auth);
  const slot2 = futureSlot(); assert.ok(slot2);
  const createdTerminal = terminalAppointments.create({ doctorId: "doc-1", scheduleId: slot2!.scheduleId, slotId: slot2!.slotId, reason: "Terminal test" });
  assert.equal(createdTerminal.success, true);
  if (createdTerminal.success) {
    assert.equal(terminalAppointments.setStatusForTesting(createdTerminal.data.id, "COMPLETED").success, true);
    assert.equal(terminalAppointments.rescheduleDoctor(createdTerminal.data.id).success, false);
  }
});

test("patient responses never expose passwords", () => {
  const auth = new AuthService();
  auth.requestOTP("0922222222");
  const otp = auth.getOTPDebugCode("0922222222"); assert.ok(otp);
  auth.verifyOTP("0922222222", otp);
  const registered = auth.register({ fullName: "Safe Patient", phone: "0922222222", email: "safe.patient@medicare.test", password: "secret123", dob: "1992-02-02", gender: "FEMALE" });
  assert.equal(registered.success, true);
  if (registered.success) assert.equal("password" in registered.data, false);

  const loggedIn = auth.login("0922222222", "secret123");
  assert.equal(loggedIn.success, true);
  if (loggedIn.success) assert.equal("password" in loggedIn.data, false);

  const current = auth.getCurrentPatient();
  assert.equal(current.success, true);
  if (current.success) assert.equal("password" in current.data, false);
});

test("OTP challenges remain independent by phone", () => {
  const auth = new AuthService();
  assert.equal(auth.requestOTP("0923333333").success, true);
  assert.equal(auth.requestOTP("0924444444").success, true);
  const otpA = auth.getOTPDebugCode("0923333333");
  const otpB = auth.getOTPDebugCode("0924444444");
  assert.ok(otpA); assert.ok(otpB);
  assert.equal(auth.verifyOTP("0923333333", otpA).success, true);
  assert.equal(auth.verifyOTP("0924444444", otpB).success, true);
  assert.equal(auth.verifyOTP("0923333333", otpA).success, false);
});

test("new OTP invalidates old OTP and old verification state", () => {
  const auth = new AuthService();
  auth.requestOTP("0925555555");
  const oldOtp = auth.getOTPDebugCode("0925555555"); assert.ok(oldOtp);
  assert.equal(auth.verifyOTP("0925555555", oldOtp).success, true);

  assert.equal(auth.requestOTP("0925555555").success, true);
  const newOtp = auth.getOTPDebugCode("0925555555"); assert.ok(newOtp);
  assert.equal(auth.verifyOTP("0925555555", oldOtp).success, false);
  assert.equal(auth.verifyOTP("0925555555", newOtp).success, true);
  assert.equal(auth.register({ fullName: "New OTP Patient", phone: "0925555555", password: "secret123", dob: "1990-01-01", gender: "MALE" }).success, true);
});

test("verified OTP state is bound to phone and retained after failed validation", () => {
  const auth = new AuthService();
  auth.requestOTP("0926666666");
  const otp = auth.getOTPDebugCode("0926666666"); assert.ok(otp);
  assert.equal(auth.verifyOTP("0926666666", otp).success, true);
  assert.equal(auth.register({ fullName: "", phone: "0926666666", password: "secret123", dob: "1990-01-01", gender: "OTHER" }).success, false);
  assert.equal(auth.register({ fullName: "Verified Patient", phone: "0927777777", password: "secret123", dob: "1990-01-01", gender: "OTHER" }).success, false);
  assert.equal(auth.register({ fullName: "Verified Patient", phone: "0926666666", password: "secret123", dob: "1990-01-01", gender: "OTHER" }).success, true);
});

test("wrong OTP is not verified", () => {
  const auth = new AuthService();
  auth.requestOTP("0928888888");
  const otp = auth.getOTPDebugCode("0928888888"); assert.ok(otp);
  assert.notEqual(otp, "000000");
  assert.equal(auth.verifyOTP("0928888888", "000000").success, false);
  assert.equal(auth.verifyOTP("0928888888", otp).success, true);
});

test("debug OTP follows test demo and production environment rules", () => {
  const testAuth = new AuthService(undefined, undefined, { NODE_ENV: "test", OTP_DEBUG_ENABLED: "false" });
  testAuth.requestOTP("0930000001");
  assert.ok(testAuth.getOTPDebugCode("0930000001"));

  const demoEnabled = new AuthService(undefined, undefined, { NODE_ENV: "demo", OTP_DEBUG_ENABLED: "true" });
  demoEnabled.requestOTP("0930000002");
  assert.ok(demoEnabled.getOTPDebugCode("0930000002"));

  const demoDisabled = new AuthService(undefined, undefined, { NODE_ENV: "demo", OTP_DEBUG_ENABLED: "false" });
  demoDisabled.requestOTP("0930000003");
  assert.equal(demoDisabled.getOTPDebugCode("0930000003"), undefined);

  const production = new AuthService(undefined, undefined, { NODE_ENV: "production", OTP_DEBUG_ENABLED: "true" });
  production.requestOTP("0930000004");
  assert.equal(production.getOTPDebugCode("0930000004"), undefined);
});

test("registration validates phone email DOB gender and OTP requirements", () => {
  const auth = new AuthService();
  assert.equal(auth.register({ fullName: "No OTP", phone: "0931111111", password: "secret123", dob: "1990-01-01", gender: "OTHER" }).success, false);

  auth.requestOTP("0931111111");
  const otp = auth.getOTPDebugCode("0931111111"); assert.ok(otp);
  auth.verifyOTP("0931111111", otp);
  assert.equal(auth.register({ fullName: "Future DOB", phone: "0931111111", password: "secret123", dob: "2999-01-01", gender: "OTHER" }).success, false);
  assert.equal(auth.register({ fullName: "Bad Gender", phone: "0931111111", password: "secret123", dob: "1990-01-01", gender: "INVALID" as never }).success, false);
  assert.equal(auth.register({ fullName: "Valid Email", phone: "0931111111", email: "unique@medicare.test", password: "secret123", dob: "1990-01-01", gender: "OTHER" }).success, true);

  const duplicatePhone = new AuthService();
  duplicatePhone.requestOTP("0932222222");
  const duplicatePhoneOtp = duplicatePhone.getOTPDebugCode("0932222222"); assert.ok(duplicatePhoneOtp);
  duplicatePhone.verifyOTP("0932222222", duplicatePhoneOtp);
  assert.equal(duplicatePhone.register({ fullName: "Phone One", phone: "0932222222", password: "secret123", dob: "1990-01-01", gender: "OTHER" }).success, true);
  assert.equal(duplicatePhone.requestOTP("0932222222").success, false);

  const duplicateEmail = new AuthService();
  duplicateEmail.requestOTP("0933333333");
  const duplicateEmailOtp = duplicateEmail.getOTPDebugCode("0933333333"); assert.ok(duplicateEmailOtp);
  duplicateEmail.verifyOTP("0933333333", duplicateEmailOtp);
  assert.equal(duplicateEmail.register({ fullName: "Email One", phone: "0933333333", email: "unique@medicare.test", password: "secret123", dob: "1990-01-01", gender: "MALE" }).success, false);
});

test("verified state expires and expired challenge is removed", () => {
  let clock = 2000000;
  const auth = new AuthService(undefined, () => clock);
  auth.requestOTP("0934444444");
  const otp = auth.getOTPDebugCode("0934444444"); assert.ok(otp);
  auth.verifyOTP("0934444444", otp);
  clock += 5 * 60 * 1000 + 1;
  assert.equal(auth.register({ fullName: "Expired Patient", phone: "0934444444", password: "secret123", dob: "1990-01-01", gender: "OTHER" }).success, false);
});


test("registerPatient API supports calls with and without email", () => {
  const phoneWithEmail = "0935555551";
  assert.equal(requestOTP(phoneWithEmail).success, true);
  const otpWithEmail = authService.getOTPDebugCode(phoneWithEmail); assert.ok(otpWithEmail);
  assert.equal(verifyOTP(phoneWithEmail, otpWithEmail).success, true);
  assert.equal(registerPatient("With Email", phoneWithEmail, "api.email@medicare.test", "x", "1990-01-01", "OTHER").success, true);
  assert.equal(loginPatient(phoneWithEmail, "x").success, true);

  const phoneWithoutEmail = "0935555552";
  assert.equal(requestOTP(phoneWithoutEmail).success, true);
  const otpWithoutEmail = authService.getOTPDebugCode(phoneWithoutEmail); assert.ok(otpWithoutEmail);
  assert.equal(verifyOTP(phoneWithoutEmail, otpWithoutEmail).success, true);
  const registered = registerPatient("Without Email", phoneWithoutEmail, "x", "1990-01-01", "MALE");
  assert.equal(registered.success, true);
  if (registered.success) assert.equal(registered.data.email, undefined);
});

test("password only requires a non-empty value", () => {
  const auth = new AuthService();
  auth.requestOTP("0935555553");
  const otp = auth.getOTPDebugCode("0935555553"); assert.ok(otp);
  auth.verifyOTP("0935555553", otp);
  assert.equal(auth.register({ fullName: "Short Password", phone: "0935555553", password: "x", dob: "1990-01-01", gender: "OTHER" }).success, true);

  const auth2 = new AuthService();
  auth2.requestOTP("0935555554");
  const otp2 = auth2.getOTPDebugCode("0935555554"); assert.ok(otp2);
  auth2.verifyOTP("0935555554", otp2);
  assert.equal(auth2.register({ fullName: "Empty Password", phone: "0935555554", password: "   ", dob: "1990-01-01", gender: "OTHER" }).success, false);
});
