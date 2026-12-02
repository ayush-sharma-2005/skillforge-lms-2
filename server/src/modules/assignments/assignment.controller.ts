import type { Response } from "express";
import mongoose from "mongoose";

import { Assignment } from "./assignment.model";
import { Submission } from "./submission.model";
import { Course } from "../courses/course.model";
import Lesson from "../lessons/lesson.model";
import Enrollment from "../enrollments/enrollment.model";
import { User } from "../auth/auth.model";

import {
  type CreateAssignmentInput,
  type UpdateAssignmentInput,
  type SubmitAssignmentInput,
  type GradeSubmissionInput,
} from "./assignment.validation";

import { runPlagiarismCheck } from "./plagiarism.service";
import { evaluateSubmissionWithAi } from "./aiEvaluation.service";
import { createNotification } from "../notifications/notification.service";

import { asyncHandler } from "../../utils/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import type { AuthRequest } from "../../middlewares/auth.middleware";

// Students must never receive the answer key of an MCQ quiz before they submit.
function stripAnswerKey(assignment: any) {
  const obj = typeof assignment?.toObject === "function" ? assignment.toObject() : { ...assignment };
  if (Array.isArray(obj.questions)) {
    obj.questions = obj.questions.map(({ correctIndex: _hidden, ...rest }: any) => rest);
  }
  return obj;
}

async function notifyInstructorOfSubmission(assignment: any, studentId: string) {
  const student = await User.findById(studentId).select("name");
  await createNotification({
    user: assignment.instructor,
    type: "new_submission",
    title: "Naya submission aaya",
    message: `${student?.name ?? "Ek student"} ne "${assignment.title}" submit kiya.`,
    link: `/instructor/assignments/${assignment._id}/submissions`,
    // A resubmission before grading should not pile up duplicate alerts.
    dedupeKey: `submission:${assignment._id}:${studentId}:${new Date().toISOString().slice(0, 10)}`,
  });
}

// CREATE ASSIGNMENT — Instructor of course or Admin
export const createAssignment = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;

  if (!userId) {
    throw new ApiError(401, "Authentication required");
  }

  const {
    courseId,
    lessonId,
    title,
    description,
    assignmentType = "text",
    allowedLanguages,
    dueDate,
    maxScore = 100,
    rubrics = [],
    questions = [],
    similarityThreshold = 40,
    isPeerReviewEnabled = false,
    peerReviewsPerSubmission = 2,
    peerReviewDeadline,
    aiEvaluationEnabled = true,
    isPublished = true,
  } = req.body as CreateAssignmentInput;

  const course = await Course.findById(courseId);
  if (!course) {
    throw new ApiError(404, "Course not found");
  }

  const isOwner = course.instructor.toString() === userId;
  const isAdmin = authReq.userRole === "admin";
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, "You can only create assignments for your own courses");
  }

  if (lessonId) {
    const lesson = await Lesson.findOne({ _id: lessonId, course: courseId });
    if (!lesson) {
      throw new ApiError(404, "Lesson not found in this course");
    }
  }

  // MCQ quizzes are graded automatically: the total is the sum of the question points,
  // and AI evaluation / peer review do not apply to them.
  const isMcq = assignmentType === "mcq";
  const quizQuestions = isMcq ? questions : [];
  const finalMaxScore = isMcq
    ? quizQuestions.reduce((sum, q) => sum + q.points, 0)
    : maxScore;

  const assignment = await Assignment.create({
    course: courseId,
    lesson: lessonId || undefined,
    instructor: userId,
    title,
    description,
    assignmentType,
    allowedLanguages: allowedLanguages || [],
    dueDate: new Date(dueDate),
    maxScore: finalMaxScore,
    rubrics,
    questions: quizQuestions,
    similarityThreshold,
    isPeerReviewEnabled: isMcq ? false : isPeerReviewEnabled,
    peerReviewsPerSubmission,
    peerReviewDeadline: peerReviewDeadline ? new Date(peerReviewDeadline) : undefined,
    aiEvaluationEnabled: isMcq ? false : aiEvaluationEnabled,
    isPublished,
  });

  res.status(201).json({
    success: true,
    message: "Assignment created successfully",
    data: assignment,
  });
});

// GET ASSIGNMENTS FOR A COURSE
export const getAssignmentsByCourse = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const courseId = typeof req.params.courseId === "string" ? req.params.courseId : "";

  if (!mongoose.Types.ObjectId.isValid(courseId)) {
    throw new ApiError(400, "Invalid course ID");
  }

  const course = await Course.findById(courseId);
  if (!course) {
    throw new ApiError(404, "Course not found");
  }

  const isInstructor = course.instructor.toString() === userId;
  const isAdmin = authReq.userRole === "admin";

  if (!isInstructor && !isAdmin) {
    // Check student enrollment
    const isEnrolled = await Enrollment.findOne({
      course: courseId,
      student: userId,
      status: "active",
    });

    if (!isEnrolled) {
      throw new ApiError(403, "You must be enrolled in this course to view assignments");
    }
  }

  const filter: Record<string, any> = { course: courseId };
  if (!isInstructor && !isAdmin) {
    filter.isPublished = true;
  }

  const assignments = await Assignment.find(filter)
    .populate("lesson", "title")
    .sort({ dueDate: 1 });

  res.status(200).json({
    success: true,
    data: isInstructor || isAdmin ? assignments : assignments.map(stripAnswerKey),
  });
});

// GET ASSIGNMENT DETAIL
export const getAssignmentById = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const assignmentId = typeof req.params.id === "string" ? req.params.id : "";

  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw new ApiError(400, "Invalid assignment ID");
  }

  const assignment = await Assignment.findById(assignmentId)
    .populate("course", "title instructor")
    .populate("lesson", "title");

  if (!assignment) {
    throw new ApiError(404, "Assignment not found");
  }

  const isOwnerOrAdmin =
    assignment.instructor.toString() === userId || authReq.userRole === "admin";

  if (!isOwnerOrAdmin) {
    // Drafts are private to the instructor, and only enrolled students may open an assignment
    if (!assignment.isPublished) {
      throw new ApiError(404, "Assignment not found");
    }

    const courseRef = assignment.course as unknown as { _id: mongoose.Types.ObjectId };
    const isEnrolled = await Enrollment.exists({
      course: courseRef._id,
      student: userId,
      status: "active",
    });

    if (!isEnrolled) {
      throw new ApiError(403, "You must be enrolled in this course to view this assignment");
    }
  }

  let mySubmission = null;
  if (userId) {
    mySubmission = await Submission.findOne({
      assignment: assignment._id,
      student: userId,
    });
  }

  res.status(200).json({
    success: true,
    data: {
      assignment: isOwnerOrAdmin ? assignment : stripAnswerKey(assignment),
      mySubmission,
    },
  });
});

// UPDATE ASSIGNMENT — Instructor or Admin
export const updateAssignment = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const assignmentId = typeof req.params.id === "string" ? req.params.id : "";

  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw new ApiError(400, "Invalid assignment ID");
  }

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) {
    throw new ApiError(404, "Assignment not found");
  }

  const isOwner = assignment.instructor.toString() === userId;
  const isAdmin = authReq.userRole === "admin";
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, "You can only update your own assignments");
  }

  const updates = req.body as UpdateAssignmentInput;

  // Changing the quiz after students have answered it would make their stored results meaningless.
  const changesQuiz =
    updates.questions !== undefined ||
    (updates.assignmentType !== undefined && updates.assignmentType !== assignment.assignmentType);
  if (changesQuiz && (await Submission.exists({ assignment: assignmentId }))) {
    throw new ApiError(409, "Questions or assignment type cannot be changed after students have submitted");
  }

  const finalType = updates.assignmentType ?? assignment.assignmentType;
  if (finalType === "mcq") {
    const finalQuestions = updates.questions ?? assignment.questions;
    if (!finalQuestions || finalQuestions.length === 0) {
      throw new ApiError(400, "An MCQ assignment needs at least one question");
    }
    if (updates.questions) {
      updates.maxScore = updates.questions.reduce((sum, q) => sum + q.points, 0);
    }
    updates.aiEvaluationEnabled = false;
    updates.isPeerReviewEnabled = false;
  }

  if (updates.dueDate) {
    updates.dueDate = new Date(updates.dueDate) as any;
  }
  if (updates.peerReviewDeadline) {
    updates.peerReviewDeadline = new Date(updates.peerReviewDeadline) as any;
  }

  const updatedAssignment = await Assignment.findByIdAndUpdate(
    assignmentId,
    { $set: updates },
    { new: true, runValidators: true }
  );

  res.status(200).json({
    success: true,
    message: "Assignment updated successfully",
    data: updatedAssignment,
  });
});

// DELETE ASSIGNMENT — Instructor or Admin
export const deleteAssignment = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const assignmentId = typeof req.params.id === "string" ? req.params.id : "";

  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw new ApiError(400, "Invalid assignment ID");
  }

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) {
    throw new ApiError(404, "Assignment not found");
  }

  const isOwner = assignment.instructor.toString() === userId;
  const isAdmin = authReq.userRole === "admin";
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, "You can only delete your own assignments");
  }

  await Assignment.findByIdAndDelete(assignmentId);
  await Submission.deleteMany({ assignment: assignmentId });

  res.status(200).json({
    success: true,
    message: "Assignment and related submissions deleted successfully",
  });
});

// SUBMIT ASSIGNMENT — Student
export const submitAssignment = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const assignmentId = typeof req.params.id === "string" ? req.params.id : "";

  if (!userId) {
    throw new ApiError(401, "Authentication required");
  }

  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw new ApiError(400, "Invalid assignment ID");
  }

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) {
    throw new ApiError(404, "Assignment not found");
  }

  // Verify enrollment
  const isEnrolled = await Enrollment.findOne({
    course: assignment.course,
    student: userId,
    status: "active",
  });

  if (!isEnrolled) {
    throw new ApiError(403, "You must be enrolled in this course to submit assignments");
  }

  // Check deadline
  if (new Date() > new Date(assignment.dueDate)) {
    throw new ApiError(400, "The due date for this assignment has passed");
  }

  const { content, language, answers } = req.body as SubmitAssignmentInput;

  // ── MCQ quiz: graded instantly and deterministically, no AI needed ──
  if (assignment.assignmentType === "mcq") {
    const questions = assignment.questions ?? [];
    if (questions.length === 0) {
      throw new ApiError(400, "This quiz has no questions yet");
    }

    // One attempt only, otherwise students could retry until they hit the answer key.
    const alreadySubmitted = await Submission.exists({
      assignment: assignment._id,
      student: userId,
    });
    if (alreadySubmitted) {
      throw new ApiError(409, "You have already submitted this quiz");
    }

    const chosen = new Map<string, number>();
    for (const a of answers ?? []) {
      if (chosen.has(a.questionId)) {
        throw new ApiError(400, "Each question can only be answered once");
      }
      chosen.set(a.questionId, a.selectedIndex);
    }
    if (chosen.size !== questions.length) {
      throw new ApiError(400, `Please answer all ${questions.length} questions before submitting`);
    }

    let score = 0;
    let correctCount = 0;
    const gradedAnswers: {
      questionId: mongoose.Types.ObjectId;
      selectedIndex: number;
      correctIndex: number;
      isCorrect: boolean;
      pointsAwarded: number;
    }[] = [];
    const summaryLines: string[] = [];

    questions.forEach((q, i) => {
      const qid = String(q._id);
      const selectedIndex = chosen.get(qid);
      if (selectedIndex === undefined) {
        throw new ApiError(400, "Answer refers to a question that is not part of this quiz");
      }
      if (selectedIndex >= q.options.length) {
        throw new ApiError(400, "Selected option is out of range");
      }

      const isCorrect = selectedIndex === q.correctIndex;
      const pointsAwarded = isCorrect ? q.points : 0;
      score += pointsAwarded;
      if (isCorrect) correctCount += 1;

      gradedAnswers.push({
        questionId: q._id as mongoose.Types.ObjectId,
        selectedIndex,
        correctIndex: q.correctIndex,
        isCorrect,
        pointsAwarded,
      });

      summaryLines.push(
        `Q${i + 1}. ${q.text}\n    Answer: ${q.options[selectedIndex]} ${
          isCorrect ? "(correct)" : `(wrong — correct: ${q.options[q.correctIndex]})`
        }`
      );
    });

    let quizSubmission;
    try {
      quizSubmission = await Submission.create({
        assignment: assignment._id,
        course: assignment.course,
        student: userId,
        content: summaryLines.join("\n"),
        submittedAt: new Date(),
        status: "graded",
        answers: gradedAnswers,
        grade: {
          score,
          feedback: `Auto-graded: ${correctCount} of ${questions.length} questions correct.`,
          rubricScores: [],
          gradedBy: assignment.instructor,
          gradedAt: new Date(),
        },
      });
    } catch (err: any) {
      // Two simultaneous requests: the unique (assignment, student) index lets only one through.
      if (err?.code === 11000) {
        throw new ApiError(409, "You have already submitted this quiz");
      }
      throw err;
    }

    await notifyInstructorOfSubmission(assignment, userId);

    res.status(200).json({
      success: true,
      message: "Quiz submitted and graded instantly",
      data: quizSubmission,
    });
    return;
  }

  if (!content || content.length < 10) {
    throw new ApiError(400, "Submission content must be at least 10 characters");
  }

  if (assignment.assignmentType === "code" && assignment.allowedLanguages && assignment.allowedLanguages.length > 0) {
    if (!language || !assignment.allowedLanguages.includes(language.toLowerCase())) {
      throw new ApiError(
        400,
        `Language must be one of: ${assignment.allowedLanguages.join(", ")}`
      );
    }
  }

  let submission = await Submission.findOne({
    assignment: assignment._id,
    student: userId,
  });

  if (submission) {
    // Update existing submission if before deadline
    submission.content = content;
    if (language) submission.language = language;
    submission.submittedAt = new Date();
    submission.status = "submitted";
    await submission.save();
  } else {
    submission = await Submission.create({
      assignment: assignment._id,
      course: assignment.course,
      student: userId,
      content,
      language,
      submittedAt: new Date(),
      status: "submitted",
    });
  }

  // Run Plagiarism Check
  await runPlagiarismCheck(submission._id);

  // Run AI Evaluation if enabled on assignment
  if (assignment.aiEvaluationEnabled) {
    await evaluateSubmissionWithAi(submission._id.toString());
  }

  await notifyInstructorOfSubmission(assignment, userId);

  // Fetch updated submission with reports
  const updatedSubmission = await Submission.findById(submission._id);

  res.status(200).json({
    success: true,
    message: "Assignment submitted successfully",
    data: updatedSubmission,
  });
});

// GET SUBMISSIONS FOR AN ASSIGNMENT — Instructor / Admin
export const getSubmissionsByAssignment = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const assignmentId = typeof req.params.id === "string" ? req.params.id : "";

  if (!mongoose.Types.ObjectId.isValid(assignmentId)) {
    throw new ApiError(400, "Invalid assignment ID");
  }

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) {
    throw new ApiError(404, "Assignment not found");
  }

  const isOwner = assignment.instructor.toString() === userId;
  const isAdmin = authReq.userRole === "admin";
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, "Only the course instructor can view all submissions");
  }

  const flaggedOnly = req.query.flagged === "true";
  const filter: Record<string, any> = { assignment: assignmentId };

  if (flaggedOnly) {
    filter["similarityReport.flaggedForReview"] = true;
  }

  const submissions = await Submission.find(filter)
    .populate("student", "name email")
    .sort({ submittedAt: -1 });

  res.status(200).json({
    success: true,
    count: submissions.length,
    data: submissions,
  });
});

// GET SUBMISSION DETAIL — Student owner, Instructor of course, or Admin
export const getSubmissionDetail = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const submissionId = typeof req.params.submissionId === "string" ? req.params.submissionId : "";

  if (!mongoose.Types.ObjectId.isValid(submissionId)) {
    throw new ApiError(400, "Invalid submission ID");
  }

  const submission = await Submission.findById(submissionId)
    .populate("student", "name email")
    .populate("assignment", "title maxScore rubrics similarityThreshold instructor");

  if (!submission) {
    throw new ApiError(404, "Submission not found");
  }

  const isStudent = submission.student._id.toString() === userId;
  const isInstructor = (submission.assignment as any)?.instructor?.toString() === userId;
  const isAdmin = authReq.userRole === "admin";

  if (!isStudent && !isInstructor && !isAdmin) {
    throw new ApiError(403, "Access denied to this submission");
  }

  res.status(200).json({
    success: true,
    data: submission,
  });
});

// GRADE SUBMISSION — Instructor or Admin
export const gradeSubmission = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const submissionId = typeof req.params.submissionId === "string" ? req.params.submissionId : "";

  if (!userId) {
    throw new ApiError(401, "Authentication required");
  }

  if (!mongoose.Types.ObjectId.isValid(submissionId)) {
    throw new ApiError(400, "Invalid submission ID");
  }

  const submission = await Submission.findById(submissionId).populate("assignment");
  if (!submission) {
    throw new ApiError(404, "Submission not found");
  }

  const assignment = submission.assignment as any;
  const isOwner = assignment?.instructor?.toString() === userId;
  const isAdmin = authReq.userRole === "admin";
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, "Only the course instructor or admin can grade this submission");
  }

  const { score, feedback, rubricScores, useAiScore } = req.body as GradeSubmissionInput;

  let finalScore: number;
  let finalFeedback: string;
  let finalRubricScores = rubricScores || [];

  if (useAiScore) {
    if (!submission.aiEvaluation) {
      throw new ApiError(400, "No AI evaluation available to approve");
    }
    finalScore = submission.aiEvaluation.suggestedScore;
    finalFeedback = feedback || submission.aiEvaluation.feedback;
    finalRubricScores =
      finalRubricScores.length > 0
        ? finalRubricScores
        : submission.aiEvaluation.rubricScores;
    submission.aiEvaluation.status = "approved";
  } else {
    if (typeof score !== "number") {
      throw new ApiError(400, "Score is required when not adopting AI score");
    }
    if (!feedback) {
      throw new ApiError(400, "Feedback is required when grading");
    }
    finalScore = score;
    finalFeedback = feedback;
    if (submission.aiEvaluation) {
      submission.aiEvaluation.status = "overridden";
    }
  }

  submission.grade = {
    score: finalScore,
    feedback: finalFeedback,
    rubricScores: finalRubricScores,
    gradedBy: new mongoose.Types.ObjectId(userId),
    gradedAt: new Date(),
  };

  submission.status = "graded";
  await submission.save();

  await createNotification({
    user: submission.student,
    type: "grade_received",
    title: "Grade mil gaya",
    message: `"${assignment.title}" mein aapko ${finalScore}/${assignment.maxScore} mile hain.`,
    link: `/courses/${submission.course}/assignments/${assignment._id}`,
  });

  res.status(200).json({
    success: true,
    message: "Submission graded successfully",
    data: submission,
  });
});

// RECHECK PLAGIARISM — Instructor or Admin
export const triggerPlagiarismCheck = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const submissionId = typeof req.params.submissionId === "string" ? req.params.submissionId : "";

  const submission = await Submission.findById(submissionId).populate("assignment");
  if (!submission) {
    throw new ApiError(404, "Submission not found");
  }

  const assignment = submission.assignment as any;
  const isOwner = assignment?.instructor?.toString() === userId;
  const isAdmin = authReq.userRole === "admin";
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, "Access denied");
  }

  if (assignment?.assignmentType === "mcq") {
    throw new ApiError(400, "MCQ quizzes are graded automatically and have no plagiarism check");
  }

  const report = await runPlagiarismCheck(submission._id);

  res.status(200).json({
    success: true,
    message: "Plagiarism check completed",
    data: report,
  });
});

// TRIGGER AI EVALUATION — Instructor or Admin
export const triggerAiEvaluation = asyncHandler(async (req, res: Response) => {
  const authReq = req as AuthRequest;
  const userId = authReq.userId;
  const submissionId = typeof req.params.submissionId === "string" ? req.params.submissionId : "";

  const submission = await Submission.findById(submissionId).populate("assignment");
  if (!submission) {
    throw new ApiError(404, "Submission not found");
  }

  const assignment = submission.assignment as any;
  const isOwner = assignment?.instructor?.toString() === userId;
  const isAdmin = authReq.userRole === "admin";
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, "Access denied");
  }

  if (assignment?.assignmentType === "mcq") {
    throw new ApiError(400, "MCQ quizzes are graded automatically and are not AI-evaluated");
  }

  const evaluation = await evaluateSubmissionWithAi(submission._id.toString());

  res.status(200).json({
    success: true,
    message: "AI evaluation completed",
    data: evaluation,
  });
});

