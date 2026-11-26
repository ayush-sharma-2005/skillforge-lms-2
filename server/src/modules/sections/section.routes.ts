import { Router } from "express";

import {
  assignLessonToSection,
  createSection,
  deleteSection,
  getCourseSections,
  reorderSections,
  updateSection,
} from "./section.controller";
import { authenticate } from "../../middlewares/auth.middleware";
import { authorize } from "../../middlewares/role.middleware";
import { validate } from "../../middlewares/validate.middleware";
import {
  assignLessonSchema,
  createSectionSchema,
  reorderSectionsSchema,
  updateSectionSchema,
} from "./section.validation";

const router = Router();

router.use(authenticate);

// Everyone with access to the course can read its sections (the controller checks enrollment / ownership)
router.get("/course/:courseId", getCourseSections);

// Everything below is for the course's instructor (or an admin)
router.post("/course/:courseId", authorize("instructor", "admin"), validate(createSectionSchema), createSection);
router.patch("/course/:courseId/reorder", authorize("instructor", "admin"), validate(reorderSectionsSchema), reorderSections);
router.patch("/lessons/:lessonId", authorize("instructor", "admin"), validate(assignLessonSchema), assignLessonToSection);
router.patch("/:sectionId", authorize("instructor", "admin"), validate(updateSectionSchema), updateSection);
router.delete("/:sectionId", authorize("instructor", "admin"), deleteSection);

export default router;
