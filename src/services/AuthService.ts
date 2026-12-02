import type { Gender, OTPChallenge, Patient, Session } from "../models/entities.js";
import { PatientRepository } from "../repositories/repositories.js";
import { failure, isValidDateOnly, nowIso, uid } from "../utils/common.js";
import { ErrorCode } from "../api/common/ErrorCode.js";
import type { ApiResponse } from "../api/common/ApiResponse.js";

export interface RegisterPatientInput { fullName: string; phone: string; email?: string; password: string; dob: string; gender: Gender; }

export class AuthService {
  private otp: OTPChallenge | undefined;
  private session: Session | undefined;
  constructor(private patients = new PatientRepository(), private now: () => number = () => Date.now()) {}

  private normalizePhone(phone: string): string { return phone.trim().replace(/[^0-9]/g, ""); }

  requestOTP(phone: string): ApiResponse<{ expiresInSeconds: number }> {
    const normalized = this.normalizePhone(phone);
    if (!/^\d{9,15}$/.test(normalized)) return failure(ErrorCode.VALIDATION_ERROR, "Invalid phone number.");
    if (this.patients.findByPhone(normalized)) return failure(ErrorCode.CONFLICT, "Phone number is already registered.");
    const code = String(Math.floor(100000 + Math.random() * 900000));
    this.otp = { phone: normalized, code, expiresAt: this.now() + 5 * 60 * 1000, verified: false };
    return { success: true, data: { expiresInSeconds: 300 } };
  }

  verifyOTP(phone: string, code: string): ApiResponse<{ verified: boolean }> {
    const normalized = this.normalizePhone(phone);
    if (!this.otp || this.otp.phone !== normalized) return failure(ErrorCode.VALIDATION_ERROR, "OTP is invalid.");
    if (this.otp.verified) return failure(ErrorCode.CONFLICT, "OTP has already been used.");
    if (this.otp.expiresAt <= this.now()) { this.otp = undefined; return failure(ErrorCode.VALIDATION_ERROR, "OTP is expired."); }
    const normalizedCode = code.trim();
    if (!/^\d{6}$/.test(normalizedCode) || this.otp.code !== normalizedCode) return failure(ErrorCode.VALIDATION_ERROR, "OTP is invalid.");
    this.otp.verified = true;
    return { success: true, data: { verified: true } };
  }

  register(input: RegisterPatientInput): ApiResponse<Patient> {
    const phone = this.normalizePhone(input.phone);
    if (!this.otp?.verified || this.otp.phone !== phone) return failure(ErrorCode.UNAUTHORIZED, "Phone verification is required.");
    if (this.otp.expiresAt <= this.now()) { this.otp = undefined; return failure(ErrorCode.VALIDATION_ERROR, "Phone verification has expired."); }
    if (this.patients.findByPhone(phone)) return failure(ErrorCode.CONFLICT, "Phone number is already registered.");
    const email = input.email?.trim();
    if (!input.fullName.trim() || input.password.length < 6 || !isValidDateOnly(input.dob) || (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
      return failure(ErrorCode.VALIDATION_ERROR, "Invalid patient registration data.");
    }
    const patient: Patient = { id: uid("patient"), fullName: input.fullName.trim(), phone, email: email || undefined,
      password: input.password, dob: input.dob, gender: input.gender, createdAt: nowIso() };
    this.patients.create(patient);
    this.otp = undefined;
    return { success: true, data: patient };
  }

  login(phone: string, password: string): ApiResponse<Patient> {
    const patient = this.patients.findByPhone(this.normalizePhone(phone));
    if (!patient || patient.password !== password) return failure(ErrorCode.UNAUTHORIZED, "Invalid phone or password.");
    this.session = { patientId: patient.id, createdAt: nowIso() };
    return { success: true, data: patient };
  }
  logout(): ApiResponse<null> { this.session = undefined; return { success: true, data: null }; }
  getCurrentPatient(): ApiResponse<Patient> {
    if (!this.session) return failure(ErrorCode.UNAUTHORIZED, "Authentication is required.");
    const patient = this.patients.findById(this.session.patientId);
    return patient ? { success: true, data: patient } : failure(ErrorCode.UNAUTHORIZED, "Session patient not found.");
  }
  getSession(): Session | undefined { return this.session; }
  getOTPDebugCode(): string | undefined { return this.otp?.verified ? undefined : this.otp?.code; }
}
