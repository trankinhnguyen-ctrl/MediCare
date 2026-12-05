import type { ApiResponse } from "./common/ApiResponse.js";
import type { Gender, PatientResponse } from "../models/entities.js";
import { authService } from "./context.js";

export function registerPatient(fullName: string, phone: string, email: string, password: string, dob: string, gender: Gender): ApiResponse<PatientResponse>;
export function registerPatient(fullName: string, phone: string, password: string, dob: string, gender: Gender): ApiResponse<PatientResponse>;
export function registerPatient(fullName: string, phone: string, emailOrPassword: string, passwordOrDob: string, dobOrGender: string | Gender, maybeGender?: Gender): ApiResponse<PatientResponse> {
  const hasEmail = maybeGender !== undefined;
  const email = hasEmail ? emailOrPassword : undefined;
  const password = hasEmail ? passwordOrDob : emailOrPassword;
  const dob = hasEmail ? dobOrGender as string : passwordOrDob;
  const gender = hasEmail ? maybeGender : dobOrGender as Gender;
  return authService.register({ fullName, phone, email, password, dob, gender });
}
export function requestOTP(phone: string): ApiResponse<{ expiresInSeconds: number }> { return authService.requestOTP(phone); }
export function verifyOTP(phone: string, otp: string): ApiResponse<{ verified: boolean }> { return authService.verifyOTP(phone, otp); }
export function loginPatient(phone: string, password: string): ApiResponse<PatientResponse> { return authService.login(phone, password); }
export function logoutPatient(): ApiResponse<null> { return authService.logout(); }
export function getCurrentPatient(): ApiResponse<PatientResponse> { return authService.getCurrentPatient(); }
