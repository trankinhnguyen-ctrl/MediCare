import type { ApiResponse } from "./common/ApiResponse.js";
import type { Doctor, Hospital, Pagination, Specialty } from "../models/entities.js";
import { doctorService } from "./context.js";
export function getDoctors(page?: number, limit?: number): ApiResponse<Pagination<Doctor>> { return doctorService.getDoctors(page, limit); }
export function getDoctorById(doctorId: string): ApiResponse<Doctor> { return doctorService.getDoctorById(doctorId); }
export function searchDoctors(keyword: string): ApiResponse<Doctor[]> { return doctorService.searchDoctors(keyword); }
export function filterDoctors(specialtyId?: string, hospitalId?: string): ApiResponse<Doctor[]> { return doctorService.filterDoctors(specialtyId, hospitalId); }
export function getSpecialties(): ApiResponse<Specialty[]> { return doctorService.getSpecialties(); }
export function getHospitals(): ApiResponse<Hospital[]> { return doctorService.getHospitals(); }
