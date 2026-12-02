import type { ApiResponse } from "./common/ApiResponse.js";
import type { Notification, Pagination } from "../models/entities.js";
import { notificationService } from "./context.js";
export function getPatientNotifications(page?: number, limit?: number, isRead?: boolean): ApiResponse<Pagination<Notification>> { return notificationService.getPatientNotifications(page, limit, isRead); }
export function getNotificationById(notificationId: string): ApiResponse<Notification> { return notificationService.getNotificationById(notificationId); }
export function markNotificationAsRead(notificationId: string): ApiResponse<Notification> { return notificationService.markAsRead(notificationId); }
