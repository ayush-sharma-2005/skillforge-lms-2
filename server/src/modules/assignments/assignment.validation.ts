import { z } from "zod";

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

export const rubricItemSchema = z.object({
  criterion: z.string().min(2, "Criterion must be at least 2 characters"),
  maxPoints: z.number().min(1, "Max points must be at least 1"),
  description: z.string().optional(),
});

export const mcqQuestionSchema = z
  .object({
    text: z.string().trim().min(3, "Question text must be at least 3 characters"),
    options: z
      .array(z.string().trim().min(1, "Options cannot be empty"))
      .min(2, "Each question needs at least 2 options")
      .max(6, "Each question can have at most 6 options"),
    correctIndex: z.number().int().min(0, "Select the correct option"),
    points: z.number().min(1, "Points must be at least 1").default(1),
  })
  .refine((q) => q.correctIndex < q.options.length, {
    message: "Correct option must be one of the listed options",
    path: ["correctIndex"],
  });

const createAssignmentBaseSchema = z.object({
  courseId: z
    .string()
    .regex(objectIdRegex, "Invalid course ID format"),
  lessonId: z
    .string()
    .regex(objectIdRegex, "Invalid lesson ID format")
    .optional(),
  title: z
    .string()
    .min(3, "Title must be at least 3 characters")
    .max(200, "Title cannot exceed 200 characters"),
  description: z
    .string()
    .min(10, "Description must be at least 10 characters"),
  assignmentType: z.enum(["text", "code", "mcq"]).default("text"),
  allowedLanguages: z.array(z.string().trim().toLowerCase()).optional(),
  dueDate: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid date format for dueDate",
    }),
  maxScore: z.number().min(1).default(100),
  rubrics: z.array(rubricItemSchema).optional().default([]),
  questions: z.array(mcqQuestionSchema).max(100, "A quiz can have at most 100 questions").optional(),
  similarityThreshold: z.number().min(0).max(100).default(40),
  isPeerReviewEnabled: z.boolean().default(false),
  peerReviewsPerSubmission: z.number().min(1).max(5).default(2),
  peerReviewDeadline: z
    .string()
    .refine((val) => !isNaN(Date.parse(val)), {
      message: "Invalid date format for peerReviewDeadline",
    })
    .optional(),
  aiEvaluationEnabled: z.boolean().default(true),
  isPublished: z.boolean().default(true),
});

export const createAssignmentSchema = createAssignmentBaseSchema.superRefine((val, ctx) => {
  if (val.assignmentType === "mcq" && (!val.questions || val.questions.length === 0)) {
    ctx.addIssue({
      code: "custom",
      message: "An MCQ assignment needs at least one question",
      path: ["questions"],
    });
  }
});

export const updateAssignmentSchema = createAssignmentBaseSchema.partial().omit({
  courseId: true,
});

// content is required for text/code submissions and answers for MCQ ones; the
// controller enforces which one applies because it depends on the assignment's type.
export const submitAssignmentSchema = z.object({
  content: z.string().optional(),
  language: z.string().trim().toLowerCase().optional(),
  answers: z
    .array(
      z.object({
        questionId: z.string().regex(objectIdRegex, "Invalid question ID format"),
        selectedIndex: z.number().int().min(0),
      })
    )
    .optional(),
});

export const gradeSubmissionSchema = z.object({
  score: z.number().min(0, "Score cannot be negative").optional(),
  feedback: z.string().min(2, "Feedback must be at least 2 characters").optional(),
  rubricScores: z
    .array(
      z.object({
        criterion: z.string(),
        score: z.number().min(0),
        feedback: z.string().optional(),
      })
    )
    .optional(),
  useAiScore: z.boolean().optional(),
});

export type CreateAssignmentInput = z.infer<typeof createAssignmentSchema>;
export type UpdateAssignmentInput = z.infer<typeof updateAssignmentSchema>;
export type SubmitAssignmentInput = z.infer<typeof submitAssignmentSchema>;
export type GradeSubmissionInput = z.infer<typeof gradeSubmissionSchema>;

