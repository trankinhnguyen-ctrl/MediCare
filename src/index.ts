import type { ApiResponse } from "./api/common/ApiResponse.js";
import { ErrorCode } from "./api/common/ErrorCode.js";
export * from './api/common/ApiResponse.js';
export * from './api/common/ApiError.js';
export * from './api/common/ErrorCode.js';
export * from "./api/index.js";
export * from "./models/entities.js";

import { authService } from "./api/context.js";
import { getDoctors, getHospitals, getSpecialties } from "./api/DoctorApi.js";
import { getDoctorSchedules, getAvailableSlots } from "./api/ScheduleApi.js";
import { requestOTP, verifyOTP, registerPatient, loginPatient } from "./api/AuthApi.js";

const sampleSuccess: ApiResponse<{ status: string }> = {
  success: true,
  data: { status: "MediCare common contract ready" },
};

const sampleFailure: ApiResponse<never> = {
  success: false,
  error: {
    code: ErrorCode.INTERNAL_ERROR,
    message: "No business logic implemented yet.",
  },
};

console.log(sampleSuccess, sampleFailure);

async function demo(): Promise<void> {
  const phone = "0901234567";
  console.log("MediCare mock API demo");
  const specialties = getSpecialties();
  const hospitals = getHospitals();
  const doctors = getDoctors(1, 5);
  console.log("Specialties:", specialties.success ? specialties.data.length : 0);
  console.log("Hospitals:", hospitals.success ? hospitals.data.length : 0);
  console.log("Doctors:", doctors.success ? doctors.data.items.length : 0);
  console.log("OTP request:", requestOTP(phone));
  const otp = authService.getOTPDebugCode(phone) ?? "";
  console.log("Simulated OTP:", otp);
  console.log("OTP verification:", verifyOTP(phone, otp));
  console.log("Registration:", registerPatient("Demo Patient", phone, "demo@medicare.test", "secret123", "1995-01-01", "OTHER"));
  console.log("Login:", loginPatient(phone, "secret123"));

  const schedules = getDoctorSchedules("doc-1");
  if (schedules.success) {
    const schedule = schedules.data.find(s => !s.isDayOff);
    if (schedule) console.log("Available slots:", getAvailableSlots(schedule.id));
  }
}

if (process.env.NODE_ENV !== "test") void demo();