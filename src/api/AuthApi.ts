import type { ApiResponse } from "./common/ApiResponse.js";
import type { Gender, Patient } from "../models/entities.js";
import { authService } from "./context.js";

export function registerPatient(fullName: string, phone: string, email: string, password: string, dob: string, gender: Gender): ApiResponse<Patient> {
  return authService.register({ fullName, phone, email, password, dob, gender });
}
export function requestOTP(phone: string): ApiResponse<{ expiresInSeconds: number }> { return authService.requestOTP(phone); }
export function verifyOTP(phone: string, otp: string): ApiResponse<{ verified: boolean }> { return authService.verifyOTP(phone, otp); }
export function loginPatient(phone: string, password: string): ApiResponse<Patient> { return authService.login(phone, password); }
export function logoutPatient(): ApiResponse<null> { return authService.logout(); }
export function getCurrentPatient(): ApiResponse<Patient> { return authService.getCurrentPatient(); }
