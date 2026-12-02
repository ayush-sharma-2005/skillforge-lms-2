import { Router } from "express";

import {
  inviteGuardian,
  acceptGuardianInvite,
  getMyGuardians,
  updateGuardianPermissions,
  revokeGuardianAccess,
  getGuardianStudents,
  getStudentProgressForGuardian,
  accessWithInviteCode,
} from "./guardianAccess.controller";

import { authenticate } from "../../middlewares/auth.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  guardianAccessSchema,
  inviteGuardianSchema,
  updateGuardianPermissionsSchema,
} from "./guardianAccess.validation";

const router = Router();

// Public: parent signs in with email + invite code (everything below needs a login)
router.post("/access", validate(guardianAccessSchema), accessWithInviteCode);

router.use(authenticate);

// Student invitation and management routes
router.post("/invite", validate(inviteGuardianSchema), inviteGuardian);
router.get("/my-guardians", getMyGuardians);
router.patch(
  "/:id/permissions",
  validate(updateGuardianPermissionsSchema),
  updateGuardianPermissions
);
router.post("/:id/revoke", revokeGuardianAccess);
router.delete("/:id", revokeGuardianAccess);

// Guardian acceptance and progress view routes
router.post("/accept/:inviteToken", acceptGuardianInvite);
router.get("/students", getGuardianStudents);
router.get("/students/:studentId/progress", getStudentProgressForGuardian);

export default router;

