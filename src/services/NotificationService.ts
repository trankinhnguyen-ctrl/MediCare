import type { ApiResponse } from "../api/common/ApiResponse.js";
import { ErrorCode } from "../api/common/ErrorCode.js";
import type { Notification, Pagination } from "../models/entities.js";
import { NotificationRepository } from "../repositories/repositories.js";
import { paginate } from "../utils/common.js";
import type { AuthService } from "./AuthService.js";

export class NotificationService {
  constructor(private auth: AuthService, private notifications = new NotificationRepository()) {}
  getPatientNotifications(page = 1, limit = 10, isRead?: boolean): ApiResponse<Pagination<Notification>> {
    const current = this.auth.getCurrentPatient(); if (!current.success) return current;
    const items = this.notifications.findByPatient(current.data.id).filter(n => isRead === undefined || n.isRead === isRead).sort((a,b) => b.createdAt.localeCompare(a.createdAt));
    return { success: true, data: paginate(items, page, limit) };
  }
  getNotificationById(id: string): ApiResponse<Notification> {
    const current = this.auth.getCurrentPatient(); if (!current.success) return current;
    const n = this.notifications.findById(id); if (!n) return { success:false,error:{code:ErrorCode.NOT_FOUND,message:"Notification not found."}};
    return n.patientId === current.data.id ? {success:true,data:n} : {success:false,error:{code:ErrorCode.FORBIDDEN,message:"You can only access your own notifications."}};
  }
  markAsRead(id: string): ApiResponse<Notification> {
    const n = this.getNotificationById(id); if (!n.success) return n;
    const updated = {...n.data,isRead:true}; this.notifications.update(updated); return {success:true,data:updated};
  }
}
