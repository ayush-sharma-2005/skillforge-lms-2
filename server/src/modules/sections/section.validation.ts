import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const createSectionSchema = z.object({
  title: z.string().trim().min(2).max(100),
});

export const updateSectionSchema = createSectionSchema;

export const reorderSectionsSchema = z.object({
  sectionIds: z.array(objectId).min(1),
});

// sectionId = null means "take this lesson out of its section"
export const assignLessonSchema = z.object({
  sectionId: objectId.nullable(),
});

export type CreateSectionInput = z.infer<typeof createSectionSchema>;
export type ReorderSectionsInput = z.infer<typeof reorderSectionsSchema>;
export type AssignLessonInput = z.infer<typeof assignLessonSchema>;
