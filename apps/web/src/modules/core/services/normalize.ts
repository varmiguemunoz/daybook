import { activitySchema, commentSchema, taskSchema, type Activity, type Comment, type Task } from '@daybook/domain';
import type { ZodType } from 'zod';

function normalized<T>(schema: ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  return result.success ? ({ ...(value as object), ...result.data } as T) : (value as T);
}

export const toComment = (value: unknown): Comment => normalized(commentSchema, value);
export const toTask = (value: unknown): Task => normalized(taskSchema, value);
export const toActivity = (value: unknown): Activity => normalized(activitySchema, value);
export const toComments = (values: unknown[]): Comment[] => values.map(toComment);
export const toTasks = (values: unknown[]): Task[] => values.map(toTask);
