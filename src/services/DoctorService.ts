import type { ApiResponse } from "../api/common/ApiResponse.js";
import { ErrorCode } from "../api/common/ErrorCode.js";
import type { Doctor, Hospital, Pagination, Specialty } from "../models/entities.js";
import { CatalogRepository, DoctorRepository } from "../repositories/repositories.js";
import { failure, paginate } from "../utils/common.js";

export class DoctorService {
  constructor(private doctors = new DoctorRepository(), private catalog = new CatalogRepository()) {}
  getDoctors(page = 1, limit = 10): ApiResponse<Pagination<Doctor>> { return { success: true, data: paginate(this.doctors.findAll(), page, limit) }; }
  getDoctorById(id: string): ApiResponse<Doctor> { const d = this.doctors.findById(id); if (!d || d.status !== "ACTIVE") return failure(ErrorCode.NOT_FOUND, "Active doctor not found."); return { success: true, data: d }; }
  searchDoctors(keyword: string): ApiResponse<Doctor[]> {
    const normalized = keyword.trim();
    return { success: true, data: normalized ? this.doctors.search(normalized) : [] };
  }
  filterDoctors(specialtyId?: string, hospitalId?: string): ApiResponse<Doctor[]> { return { success: true, data: this.doctors.filter(specialtyId, hospitalId) }; }
  getSpecialties(): ApiResponse<Specialty[]> { return { success: true, data: this.catalog.getSpecialties() }; }
  getHospitals(): ApiResponse<Hospital[]> { return { success: true, data: this.catalog.getHospitals() }; }
}
