import type { Response } from "express";
import mongoose from "mongoose";

import Section from "./section.model";
import Lesson from "../lessons/lesson.model";
import { Course } from "../courses/course.model";
import Enrollment from "../enrollments/enrollment.model";
import type { AuthRequest } from "../../middlewares/auth.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import type {
  AssignLessonInput,
  CreateSectionInput,
  ReorderSectionsInput,
} from "./section.validation";

const param = (value: string | string[] | undefined): string =>
  Array.isArray(value) ? value[0] ?? "" : value ?? "";

const requireValidId = (id: string, label: string): void => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, `Invalid ${label} ID`);
  }
};

/** Loads a course and makes sure the logged-in user owns it (or is an admin). */
const loadOwnedCourse = async (courseId: string, req: AuthRequest) => {
  requireValidId(courseId, "course");
  const course = await Course.findById(courseId);
  if (!course) throw new ApiError(404, "Course not found");
  if (course.instructor.toString() !== req.userId && req.userRole !== "admin") {
    throw new ApiError(403, "You can only manage sections in your own courses");
  }
  return course;
};

// GET /api/sections/course/:courseId
// Each section comes with the ids of the lessons inside it, so the client can group its lesson list.
export const getCourseSections = asyncHandler(async (req: AuthRequest, res: Response) => {
  const courseId = param(req.params.courseId);
  requireValidId(courseId, "course");

  const course = await Course.findById(courseId);
  if (!course) throw new ApiError(404, "Course not found");

  const isOwnerOrAdmin =
    Boolean(req.userId) && (course.instructor.toString() === req.userId || req.userRole === "admin");

  if (!isOwnerOrAdmin) {
    if (!course.isPublished) throw new ApiError(404, "Published course not found");
    if (!req.userId) throw new ApiError(401, "Authentication required");

    const enrolled = await Enrollment.exists({
      student: req.userId,
      course: course._id,
      status: "active",
    });
    if (!enrolled) throw new ApiError(403, "Active enrollment required to see course sections");
  }

  const [sections, lessons] = await Promise.all([
    Section.find({ course: course._id }).sort({ order: 1 }),
    Lesson.find({ course: course._id, section: { $exists: true, $ne: null } })
      .select("_id section order")
      .sort({ order: 1 }),
  ]);

  const data = sections.map((section) => ({
    _id: section._id,
    title: section.title,
    order: section.order,
    lessonIds: lessons
      .filter((lesson) => lesson.section?.toString() === section._id.toString())
      .map((lesson) => lesson._id),
  }));

  res.status(200).json({ success: true, data: { sections: data } });
});

// POST /api/sections/course/:courseId
export const createSection = asyncHandler(async (req: AuthRequest, res: Response) => {
  const course = await loadOwnedCourse(param(req.params.courseId), req);
  const { title } = req.body as CreateSectionInput;

  const last = await Section.findOne({ course: course._id }).sort({ order: -1 });
  const section = await Section.create({
    course: course._id,
    title,
    order: (last?.order ?? 0) + 1,
  });

  res.status(201).json({
    success: true,
    message: "Section created successfully",
    data: { section },
  });
});

// PATCH /api/sections/course/:courseId/reorder   body: { sectionIds: [...] }
export const reorderSections = asyncHandler(async (req: AuthRequest, res: Response) => {
  const course = await loadOwnedCourse(param(req.params.courseId), req);
  const { sectionIds } = req.body as ReorderSectionsInput;

  const existing = await Section.find({ course: course._id }).select("_id");
  const existingIds = new Set(existing.map((s) => s._id.toString()));
  const sent = new Set(sectionIds.map((id) => id.toString()));

  if (sent.size !== sectionIds.length || sent.size !== existingIds.size || [...sent].some((id) => !existingIds.has(id))) {
    throw new ApiError(400, "sectionIds must list every section of this course exactly once");
  }

  await Section.bulkWrite(
    sectionIds.map((id, index) => ({
      updateOne: { filter: { _id: id, course: course._id }, update: { $set: { order: index + 1 } } },
    }))
  );

  res.status(200).json({ success: true, message: "Sections reordered successfully" });
});

// PATCH /api/sections/lessons/:lessonId   body: { sectionId: string | null }
export const assignLessonToSection = asyncHandler(async (req: AuthRequest, res: Response) => {
  const lessonId = param(req.params.lessonId);
  requireValidId(lessonId, "lesson");
  const { sectionId } = req.body as AssignLessonInput;

  const lesson = await Lesson.findById(lessonId);
  if (!lesson) throw new ApiError(404, "Lesson not found");

  await loadOwnedCourse(lesson.course.toString(), req);

  if (sectionId === null) {
    lesson.set("section", undefined);
  } else {
    const section = await Section.findById(sectionId);
    if (!section || section.course.toString() !== lesson.course.toString()) {
      throw new ApiError(400, "That section does not belong to this lesson's course");
    }
    lesson.section = section._id;
  }

  await lesson.save();

  res.status(200).json({ success: true, message: "Lesson moved successfully" });
});

// PATCH /api/sections/:sectionId   body: { title }
export const updateSection = asyncHandler(async (req: AuthRequest, res: Response) => {
  const sectionId = param(req.params.sectionId);
  requireValidId(sectionId, "section");

  const section = await Section.findById(sectionId);
  if (!section) throw new ApiError(404, "Section not found");

  await loadOwnedCourse(section.course.toString(), req);

  section.title = (req.body as CreateSectionInput).title;
  await section.save();

  res.status(200).json({
    success: true,
    message: "Section updated successfully",
    data: { section },
  });
});

// DELETE /api/sections/:sectionId   (the lessons stay, they just lose their section)
export const deleteSection = asyncHandler(async (req: AuthRequest, res: Response) => {
  const sectionId = param(req.params.sectionId);
  requireValidId(sectionId, "section");

  const section = await Section.findById(sectionId);
  if (!section) throw new ApiError(404, "Section not found");

  await loadOwnedCourse(section.course.toString(), req);

  await Lesson.updateMany({ section: section._id }, { $unset: { section: 1 } });
  await section.deleteOne();

  // keep the remaining sections numbered 1, 2, 3...
  const rest = await Section.find({ course: section.course }).sort({ order: 1 }).select("_id");
  if (rest.length > 0) {
    await Section.bulkWrite(
      rest.map((s, index) => ({
        updateOne: { filter: { _id: s._id }, update: { $set: { order: index + 1 } } },
      }))
    );
  }

  res.status(200).json({ success: true, message: "Section deleted successfully" });
});
