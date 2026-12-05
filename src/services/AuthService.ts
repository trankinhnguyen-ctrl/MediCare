import type { Gender, OTPChallenge, Patient, PatientResponse, Session } from "../models/entities.js";
import { PatientRepository } from "../repositories/repositories.js";
import { failure, isValidDateOnly, nowIso, uid } from "../utils/common.js";
import { ErrorCode } from "../api/common/ErrorCode.js";
import type { ApiResponse } from "../api/common/ApiResponse.js";

export interface RegisterPatientInput { fullName: string; phone: string; email?: string; password: string; dob: string; gender: Gender; }

export class AuthService {
  private otps = new Map<string, OTPChallenge>();
  private session: Session | undefined;
  constructor(private patients = new PatientRepository(), private now: () => number = () => Date.now(), private environment: NodeJS.ProcessEnv = process.env) {}

  private normalizePhone(phone: string): string { return phone.trim().replace(/[^0-9]/g, ""); }

  private toPatientResponse(patient: Patient): PatientResponse {
    const { password: _password, ...safePatient } = patient;
    return safePatient;
  }

  private isDebugEnabled(): boolean {
    const env = (this.environment.NODE_ENV ?? "").toLowerCase();
    if (env === "test") return true;
    if (env === "production") return false;
    if (env === "development" || env === "demo") return this.environment.OTP_DEBUG_ENABLED === "true";
    return false;
  }

  requestOTP(phone: string): ApiResponse<{ expiresInSeconds: number }> {
    const normalized = this.normalizePhone(phone);
    if (!/^\d{9,15}$/.test(normalized)) return failure(ErrorCode.VALIDATION_ERROR, "Invalid phone number.");
    if (this.patients.findByPhone(normalized)) return failure(ErrorCode.CONFLICT, "Phone number is already registered.");
    const code = String(Math.floor(100000 + Math.random() * 900000));
    this.otps.set(normalized, { phone: normalized, code, expiresAt: this.now() + 5 * 60 * 1000, verified: false, used: false });
    return { success: true, data: { expiresInSeconds: 300 } };
  }

  verifyOTP(phone: string, code: string): ApiResponse<{ verified: boolean }> {
    const normalized = this.normalizePhone(phone);
    const challenge = this.otps.get(normalized);
    if (!challenge) return failure(ErrorCode.VALIDATION_ERROR, "OTP is invalid.");
    if (challenge.expiresAt <= this.now()) { this.otps.delete(normalized); return failure(ErrorCode.VALIDATION_ERROR, "OTP is expired."); }
    if (challenge.used) return failure(ErrorCode.CONFLICT, "OTP has already been used.");
    const normalizedCode = code.trim();
    if (!/^\d{6}$/.test(normalizedCode) || challenge.code !== normalizedCode) return failure(ErrorCode.VALIDATION_ERROR, "OTP is invalid.");
    challenge.verified = true;
    challenge.used = true;
    return { success: true, data: { verified: true } };
  }

  register(input: RegisterPatientInput): ApiResponse<PatientResponse> {
    const phone = this.normalizePhone(input.phone);
    const challenge = this.otps.get(phone);
    if (!challenge?.verified || !challenge.used) return failure(ErrorCode.UNAUTHORIZED, "Phone verification is required.");
    if (challenge.expiresAt <= this.now()) { this.otps.delete(phone); return failure(ErrorCode.VALIDATION_ERROR, "Phone verification has expired."); }

    const fullName = input.fullName?.trim() ?? "";
    const email = input.email?.trim().toLowerCase();
    if (!fullName) return failure(ErrorCode.VALIDATION_ERROR, "Full name is required.");
    if (!/^\d{9,15}$/.test(phone)) return failure(ErrorCode.VALIDATION_ERROR, "Invalid phone number.");
    if (!input.password || !input.password.trim()) return failure(ErrorCode.VALIDATION_ERROR, "Password is required.");
    if (!isValidDateOnly(input.dob)) return failure(ErrorCode.VALIDATION_ERROR, "Invalid date of birth.");
    if (input.dob > new Date(this.now()).toISOString().slice(0, 10)) return failure(ErrorCode.VALIDATION_ERROR, "Date of birth cannot be in the future.");
    if (input.gender !== "MALE" && input.gender !== "FEMALE" && input.gender !== "OTHER") return failure(ErrorCode.VALIDATION_ERROR, "Invalid gender.");
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return failure(ErrorCode.VALIDATION_ERROR, "Invalid email address.");

    if (this.patients.findByPhone(phone)) return failure(ErrorCode.CONFLICT, "Phone number is already registered.");
    if (email && this.patients.findByEmail(email)) return failure(ErrorCode.CONFLICT, "Email is already registered.");

    const patient: Patient = { id: uid("patient"), fullName, phone, email: email || undefined,
      password: input.password, dob: input.dob, gender: input.gender, createdAt: nowIso() };
    const created = this.patients.create(patient);
    this.otps.delete(phone);
    return { success: true, data: this.toPatientResponse(created) };
  }

  login(phone: string, password: string): ApiResponse<PatientResponse> {
    const patient = this.patients.findByPhone(this.normalizePhone(phone));
    if (!patient || patient.password !== password) return failure(ErrorCode.UNAUTHORIZED, "Invalid phone or password.");
    this.session = { patientId: patient.id, createdAt: nowIso() };
    return { success: true, data: this.toPatientResponse(patient) };
  }
  logout(): ApiResponse<null> { this.session = undefined; return { success: true, data: null }; }
  getCurrentPatient(): ApiResponse<PatientResponse> {
    if (!this.session) return failure(ErrorCode.UNAUTHORIZED, "Authentication is required.");
    const patient = this.patients.findById(this.session.patientId);
    return patient ? { success: true, data: this.toPatientResponse(patient) } : failure(ErrorCode.UNAUTHORIZED, "Session patient not found.");
  }
  getSession(): Session | undefined { return this.session; }
  getOTPDebugCode(phone: string): string | undefined {
    if (!this.isDebugEnabled()) return undefined;
    const challenge = this.otps.get(this.normalizePhone(phone));
    if (!challenge) return undefined;
    if (challenge.expiresAt <= this.now()) { this.otps.delete(this.normalizePhone(phone)); return undefined; }
    return challenge.code;
  }
}
