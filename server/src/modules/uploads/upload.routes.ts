import { Router } from "express";

import { getVideoUploadSignature } from "./upload.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { authorize } from "../../middlewares/role.middleware";

const router = Router();

router.use(authenticate);

// Instructor asks for permission to upload a lesson video to Cloudinary
router.post("/video-signature", authorize("instructor", "admin"), getVideoUploadSignature);

export default router;