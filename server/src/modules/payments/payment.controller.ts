import { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

import Enrollment from "../enrollments/enrollment.model";
import { AuthRequest } from "../../middlewares/auth.middleware";
import {
  createRazorpayOrder,
  getRazorpayKeys,
  isDemoPaymentMode,
  verifyCheckoutSignature,
  verifyWebhookSignature,
} from "./razorpay.service";

// Marks an enrollment as paid and unlocks the course. Safe to call twice
// (the browser callback and the webhook can both arrive).
const activateEnrollment = async (
  orderId: string,
  paymentId: string
) => {
  return Enrollment.findOneAndUpdate(
    { razorpayOrderId: orderId, paymentStatus: { $ne: "paid" } },
    {
      $set: {
        status: "active",
        paymentStatus: "paid",
        paymentId,
        enrolledAt: new Date(),
      },
    },
    { new: true }
  );
};

// Step 1: create a Razorpay order for the student's pending enrollment
export const createPaymentOrder = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const studentId = req.userId;
    const { courseId } = req.params;

    if (!studentId) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    if (!mongoose.isValidObjectId(courseId)) {
      res.status(400).json({ success: false, message: "Invalid course ID" });
      return;
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
    });

    if (!enrollment) {
      res.status(404).json({
        success: false,
        message: "No enrollment found. Enroll in the course first",
      });
      return;
    }

    if (enrollment.paymentStatus === "paid" || enrollment.paymentStatus === "free") {
      res.status(409).json({
        success: false,
        message: "This course is already unlocked for you",
      });
      return;
    }

    if (enrollment.status === "cancelled") {
      res.status(409).json({
        success: false,
        message: "This enrollment was cancelled",
      });
      return;
    }

    if (isDemoPaymentMode()) {
      res.status(200).json({
        success: true,
        data: { mode: "demo", amount: enrollment.amount },
      });
      return;
    }

    const { keyId } = getRazorpayKeys();

    // Always create a fresh order so a retry after a failed or abandoned attempt works.
    const order = await createRazorpayOrder({
      amount: enrollment.amount,
      receipt: enrollment._id.toString(),
      notes: {
        enrollmentId: enrollment._id.toString(),
        courseId: String(courseId),
        studentId: String(studentId),
      },
    });

    enrollment.razorpayOrderId = order.id;
    await enrollment.save();

    res.status(200).json({
      success: true,
      data: {
        mode: "razorpay",
        orderId: order.id,
        amount: order.amount,
        currency: order.currency,
        keyId,
      },
    });
  } catch (error) {
    next(error);
  }
};

// Demo mode only: pretend the payment succeeded so the flow can be tested without Razorpay.
export const demoPay = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!isDemoPaymentMode()) {
      res.status(404).json({ success: false, message: "Route not found" });
      return;
    }

    const studentId = req.userId;
    const { courseId } = req.params;

    if (!studentId) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    if (!mongoose.isValidObjectId(courseId)) {
      res.status(400).json({ success: false, message: "Invalid course ID" });
      return;
    }

    const enrollment = await Enrollment.findOneAndUpdate(
      {
        student: studentId,
        course: courseId,
        paymentStatus: "pending",
        status: "pending",
      },
      {
        $set: {
          status: "active",
          paymentStatus: "paid",
          paymentId: `demo_${Date.now()}`,
          enrolledAt: new Date(),
        },
      },
      { new: true }
    );

    if (!enrollment) {
      res.status(409).json({
        success: false,
        message: "No pending enrollment to pay for",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Demo payment successful. The course is now unlocked",
      data: { enrollment },
    });
  } catch (error) {
    next(error);
  }
};

// Step 2: browser reports a successful payment; verify the signature before unlocking
export const verifyPayment = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const studentId = req.userId;
    const { courseId } = req.params;
    const {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    } = req.body ?? {};

    if (!studentId) {
      res.status(401).json({ success: false, message: "Authentication required" });
      return;
    }

    if (!mongoose.isValidObjectId(courseId)) {
      res.status(400).json({ success: false, message: "Invalid course ID" });
      return;
    }

    if (
      typeof orderId !== "string" ||
      typeof paymentId !== "string" ||
      typeof signature !== "string"
    ) {
      res.status(400).json({
        success: false,
        message: "Missing payment details",
      });
      return;
    }

    const enrollment = await Enrollment.findOne({
      student: studentId,
      course: courseId,
    });

    if (!enrollment || enrollment.razorpayOrderId !== orderId) {
      res.status(404).json({
        success: false,
        message: "No matching payment order found for this course",
      });
      return;
    }

    if (enrollment.paymentStatus === "paid") {
      res.status(200).json({
        success: true,
        message: "Payment already confirmed",
        data: { enrollment },
      });
      return;
    }

    if (!verifyCheckoutSignature(orderId, paymentId, signature)) {
      res.status(400).json({
        success: false,
        message: "Payment verification failed",
      });
      return;
    }

    const updated =
      (await activateEnrollment(orderId, paymentId)) ??
      (await Enrollment.findById(enrollment._id));

    res.status(200).json({
      success: true,
      message: "Payment successful. The course is now unlocked",
      data: { enrollment: updated },
    });
  } catch (error) {
    next(error);
  }
};

// Safety net: Razorpay tells us about the payment even if the student closed the tab.
export const razorpayWebhook = async (
  req: Request & { rawBody?: Buffer },
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const signature = req.headers["x-razorpay-signature"];

    if (
      !req.rawBody ||
      typeof signature !== "string" ||
      !verifyWebhookSignature(req.rawBody, signature)
    ) {
      res.status(400).json({ success: false, message: "Invalid signature" });
      return;
    }

    const event = req.body?.event;

    if (event === "payment.captured" || event === "order.paid") {
      const payment = req.body?.payload?.payment?.entity;
      const orderId: unknown = payment?.order_id ?? req.body?.payload?.order?.entity?.id;
      const paymentId: unknown = payment?.id;

      if (typeof orderId === "string" && typeof paymentId === "string") {
        await activateEnrollment(orderId, paymentId);
      }
    }

    // Always 200 for valid signatures so Razorpay stops retrying.
    res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};
