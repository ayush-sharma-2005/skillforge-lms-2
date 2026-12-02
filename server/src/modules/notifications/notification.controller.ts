import type { Response } from "express";
import mongoose from "mongoose";

import { Notification } from "./notification.model";
import { asyncHandler } from "../../utils/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import type { AuthRequest } from "../../middlewares/auth.middleware";

function requireUserId(req: unknown): string {
  const userId = (req as AuthRequest).userId;
  if (!userId) throw new ApiError(401, "Authentication required");
  return userId;
}

// GET /api/notifications?limit=20&unread=true
export const listNotifications = asyncHandler(async (req, res: Response) => {
  const userId = requireUserId(req);
  const limit = Math.min(Math.max(Number(req.query.limit) || 20, 1), 100);
  const filter: Record<string, unknown> = { user: userId };
  if (req.query.unread === "true") filter.readAt = null;

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ user: userId, readAt: null }),
  ]);

  res.status(200).json({
    success: true,
    data: { notifications, unreadCount },
  });
});

// GET /api/notifications/unread-count
export const getUnreadCount = asyncHandler(async (req, res: Response) => {
  const userId = requireUserId(req);
  const unreadCount = await Notification.countDocuments({ user: userId, readAt: null });
  res.status(200).json({ success: true, data: { unreadCount } });
});

// PATCH /api/notifications/read-all
export const markAllRead = asyncHandler(async (req, res: Response) => {
  const userId = requireUserId(req);
  await Notification.updateMany({ user: userId, readAt: null }, { readAt: new Date() });
  res.status(200).json({ success: true, data: { unreadCount: 0 } });
});

// PATCH /api/notifications/:id/read
export const markRead = asyncHandler(async (req, res: Response) => {
  const userId = requireUserId(req);
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, "Invalid notification ID");
  }

  // Filtering by user means nobody can touch someone else's notification.
  const notification = await Notification.findOneAndUpdate(
    { _id: id, user: userId },
    { readAt: new Date() },
    { new: true }
  );
  if (!notification) throw new ApiError(404, "Notification not found");

  res.status(200).json({ success: true, data: notification });
});
