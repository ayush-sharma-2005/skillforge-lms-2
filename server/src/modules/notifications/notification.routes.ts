import { Router } from "express";

import { authenticate } from "../../middlewares/auth.middleware";
import {
  getUnreadCount,
  listNotifications,
  markAllRead,
  markRead,
} from "./notification.controller";

const router = Router();

router.use(authenticate);

router.get("/", listNotifications);
router.get("/unread-count", getUnreadCount);
router.patch("/read-all", markAllRead);
router.patch("/:id/read", markRead);

export default router;
