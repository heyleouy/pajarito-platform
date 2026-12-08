import { z } from 'zod';

/** Mirrors supabase/config.toml: ≥10 chars with lower, upper and digits. */
export const passwordSchema = z
  .string()
  .min(10)
  .max(128)
  .refine((v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /[0-9]/.test(v));
