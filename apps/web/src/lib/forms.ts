import { z } from 'zod';
import { ORGANIZATION_KINDS, ORGANIZATION_STATUSES, containsContactInfo } from '@pajarito/domain';

/** Treat a missing form field as an empty string so optional fields validate the same with or without the browser sending them. */
export const optional = <T extends z.ZodType>(schema: T) => z.preprocess((v) => v ?? '', schema);

export const organizationSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'too_short')
    .max(120)
    .refine((v) => !containsContactInfo(v), 'contact_info_detected'),
  kind: z.enum(ORGANIZATION_KINDS),
  city: optional(
    z
      .string()
      .trim()
      .max(80)
      .refine((v) => !containsContactInfo(v), 'contact_info_detected')
      .transform((v) => v || null),
  ),
  status: optional(z.enum(['', ...ORGANIZATION_STATUSES]).transform((v) => (v === '' ? null : v))),
});
