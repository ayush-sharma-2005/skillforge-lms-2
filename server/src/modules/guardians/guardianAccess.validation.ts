import { z } from "zod";

const permissionsSchema = z.object({
  viewCourses: z.boolean().optional(),
  viewProgress: z.boolean().optional(),
  viewCertificates: z.boolean().optional(),
  viewAttendanceTime: z.boolean().optional(),
});

export const inviteGuardianSchema = z.object({
  guardianEmail: z.string().email("Invalid guardian email address"),
  relationship: z
    .enum(["parent", "guardian", "sponsor", "mentor"])
    .default("parent"),
  permissions: permissionsSchema.optional(),
});

export const updateGuardianPermissionsSchema = z.object({
  permissions: z.object({
    viewCourses: z.boolean().optional(),
    viewProgress: z.boolean().optional(),
    viewCertificates: z.boolean().optional(),
    viewAttendanceTime: z.boolean().optional(),
  }),
});

// Parent signs in with the email the student invited + the invite code (no password).
export const guardianAccessSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  code: z
    .string()
    .trim()
    .min(10, "Enter the full invite code")
    .max(200, "Invite code is too long")
    .regex(/^[A-Za-z0-9_-]+$/, "Invite code looks wrong"),
});

export type GuardianAccessInput = z.infer<typeof guardianAccessSchema>;

export type InviteGuardianInput = z.infer<typeof inviteGuardianSchema>;
export type UpdateGuardianPermissionsInput = z.infer<
  typeof updateGuardianPermissionsSchema
>;

