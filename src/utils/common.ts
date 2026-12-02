import type { ApiResponse } from "../api/common/ApiResponse.js";
import type { ApiError } from "../api/common/ApiError.js";
import { ErrorCode } from "../api/common/ErrorCode.js";

export function success<T>(data: T): ApiResponse<T> { return { success: true, data }; }
export function failure(code: ErrorCode, message: string): ApiResponse<never> {
  const error: ApiError = { code, message }; return { success: false, error };
}
export function uid(prefix: string): string { return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`; }
export function nowIso(): string { return new Date().toISOString(); }
export function isoDate(date: Date): string { return date.toISOString().slice(0, 10); }
export function isValidDateOnly(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`); return !Number.isNaN(date.getTime()) && isoDate(date) === value;
}
export function combineDateTime(date: string, time: string): Date { return new Date(`${date}T${time}:00.000Z`); }
export function normalizePagination(page = 1, limit = 10): { page: number; limit: number } {
  return { page: Number.isInteger(page) && page > 0 ? page : 1, limit: Number.isInteger(limit) && limit > 0 && limit <= 100 ? limit : 10 };
}
export function paginate<T>(items: T[], page = 1, limit = 10): {items: T[]; page: number; limit: number; total: number} {
  const normalized = normalizePagination(page, limit);
  return { items: items.slice((normalized.page - 1) * normalized.limit, normalized.page * normalized.limit), page: normalized.page, limit: normalized.limit, total: items.length };
}
