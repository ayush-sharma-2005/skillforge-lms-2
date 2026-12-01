import { Router } from "express";

import {
  enrollInCourse,
  getMyEnrollments,
} from "./enrollment.controller";

import {
  createPaymentOrder,
  demoPay,
  verifyPayment,
} from "../payments/payment.controller";

import { authenticate } from "../../middlewares/auth.middleware";

const router = Router();

router.post("/:courseId", authenticate, enrollInCourse);

router.get("/my-enrollments", authenticate, getMyEnrollments);

router.post("/:courseId/payment/order", authenticate, createPaymentOrder);

router.post("/:courseId/payment/verify", authenticate, verifyPayment);

// Only works when PAYMENT_MODE=demo (404 otherwise)
router.post("/:courseId/payment/demo", authenticate, demoPay);

export default router;