import { z } from 'zod';
import { LABEL_COLORS } from '../vocab/label';
import { idSchema, timestampSchema } from './primitives';

const labelName = z.string().trim().min(1).max(40);

export const labelSchema = z.object({
  id: idSchema,
  workspaceId: idSchema,
  name: labelName,
  color: z.enum(LABEL_COLORS).default('gray'),
  order: z.number().int().nonnegative().default(0),
  createdAt: timestampSchema,
});

export type Label = z.infer<typeof labelSchema>;

export const createLabelInputSchema = z.object({
  name: labelName,
  color: z.enum(LABEL_COLORS).optional(),
});

export const updateLabelInputSchema = z
  .object({ name: labelName, color: z.enum(LABEL_COLORS), order: z.number().int().nonnegative() })
  .partial()
  .refine(patch => Object.keys(patch).length > 0, 'Send at least one field to change');

export type CreateLabelInput = z.infer<typeof createLabelInputSchema>;
export type UpdateLabelInput = z.infer<typeof updateLabelInputSchema>;
