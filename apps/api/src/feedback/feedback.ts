import { z } from 'zod';

export const feedbackSchema = z
  .object({
    message: z.string().trim().min(1, 'Write something first').max(2000),
    mayQuote: z.boolean(),
    name: z.string().trim().max(40).default(''),
  })
  .refine(({ mayQuote, name }) => !mayQuote || name, 'A name is required')
  // Without the permission, a name has no use here.
  .transform((input) => ({ ...input, name: input.mayQuote ? input.name : '' }));

export type FeedbackInput = z.output<typeof feedbackSchema>;
