import type mongoose from "mongoose";

import { Notification, type NotificationType } from "./notification.model";
import { Assignment } from "../assignments/assignment.model";
import { Submission } from "../assignments/submission.model";
import Enrollment from "../enrollments/enrollment.model";

type Id = mongoose.Types.ObjectId | string;

interface CreateInput {
  user: Id;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  dedupeKey?: string;
}

/**
 * Creates a notification. Never throws: a failed notification must not make
 * grading or submitting fail, so errors are only logged.
 */
export async function createNotification(input: CreateInput): Promise<void> {
  try {
    await Notification.create(input);
  } catch (err: any) {
    if (err?.code === 11000) return; // duplicate (same dedupeKey) — already notified
    console.error("Failed to create notification:", err);
  }
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Notifies enrolled students about published assignments that are due within
 * the next 24 hours and that they have not submitted yet. Safe to run often:
 * dedupeKey keeps it to one reminder per student per assignment.
 */
export async function createDeadlineReminders(now = new Date()): Promise<number> {
  const dueSoon = await Assignment.find({
    isPublished: true,
    dueDate: { $gt: now, $lte: new Date(now.getTime() + DAY_MS) },
  }).select("title course dueDate");

  let created = 0;

  for (const assignment of dueSoon) {
    const [enrollments, submitted] = await Promise.all([
      Enrollment.find({ course: assignment.course, status: "active" }).select("student"),
      Submission.find({ assignment: assignment._id }).select("student"),
    ]);
    const done = new Set(submitted.map((s) => String(s.student)));

    for (const enrollment of enrollments) {
      const studentId = String(enrollment.student);
      if (done.has(studentId)) continue;

      const dedupeKey = `deadline:${assignment._id}`;
      const exists = await Notification.exists({ user: studentId, dedupeKey });
      if (exists) continue;

      await createNotification({
        user: studentId,
        type: "deadline_tomorrow",
        title: "Deadline kal hai",
        message: `"${assignment.title}" ki due date ${assignment.dueDate.toLocaleString("en-IN")} hai.`,
        link: `/courses/${assignment.course}/assignments/${assignment._id}`,
        dedupeKey,
      });
      created += 1;
    }
  }

  return created;
}

/** Starts an hourly background check for deadline reminders. */
export function startDeadlineReminderJob(): NodeJS.Timeout {
  const run = () =>
    createDeadlineReminders().catch((err) =>
      console.error("Deadline reminder job failed:", err)
    );
  void run();
  const timer = setInterval(run, 60 * 60 * 1000);
  timer.unref();
  return timer;
}
