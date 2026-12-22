import { z } from "zod";
import {
  passwordSchema,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  USERNAME_PATTERN,
} from "./credentialRules";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const signupSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, "Display name is required.")
    .max(80, "Display name must be 80 characters or fewer."),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Username is required.")
    .min(USERNAME_MIN_LENGTH, "Username must be at least 3 characters.")
    .max(USERNAME_MAX_LENGTH, "Username must be 30 characters or fewer.")
    .regex(
      USERNAME_PATTERN,
      "Use only letters, numbers, dots, underscores, and hyphens.",
    ),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .min(1, "Email is required.")
    .max(254, "Email must be 254 characters or fewer.")
    .regex(EMAIL_PATTERN, "Enter a valid email address."),
  password: passwordSchema,
  acceptedTerms: z
    .boolean()
    .refine(
      (accepted) => accepted,
      "Agree to the Terms and Privacy Policy to continue.",
    ),
});

export type SignupFormValues = z.infer<typeof signupSchema>;
