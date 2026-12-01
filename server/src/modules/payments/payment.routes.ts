import { Router } from "express";

import { razorpayWebhook } from "./payment.controller";

const router = Router();

// Called by Razorpay's servers, so no authenticate middleware (the signature is the auth).
router.post("/razorpay/webhook", razorpayWebhook);

export default router;