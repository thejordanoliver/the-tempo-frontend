import {
  passwordSchema,
  PASSWORD_REQUIREMENTS,
  USERNAME_PATTERN,
  USERNAME_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
} from "./credentialRules";
import { FAVORITE_SPORT_LEAGUES } from "constants/leagues";
import type { FavoriteSportId } from "constants/leagues";
import {
  normalizeFavoriteTeamKey,
  type FavoriteTeamKey,
} from "types/favorites";
import { z } from "zod";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FAVORITE_SPORT_IDS = new Set<string>(FAVORITE_SPORT_LEAGUES);

export const SIGNUP_PASSWORD_REQUIREMENTS = PASSWORD_REQUIREMENTS;

const favoriteTeamSchema = z.custom<FavoriteTeamKey>(
  (value) => normalizeFavoriteTeamKey(value) !== null,
  "Select a valid favorite team.",
);

const favoriteSportSchema = z.custom<FavoriteSportId>(
  (value) => typeof value === "string" && FAVORITE_SPORT_IDS.has(value),
  "Select a valid favorite league.",
);

export const signupSchema = z
  .object({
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
    confirmPassword: z
      .string()
      .min(1, "Confirm your password.")
      .max(128, "Password must be 128 characters or fewer."),
    favoriteTeams: z.array(favoriteTeamSchema),
    favoriteSports: z.array(favoriteSportSchema),
    profileImage: z.string().nullable(),
    bannerImage: z.string().nullable(),
    acceptedTerms: z
      .boolean()
      .refine(
        (accepted) => accepted,
        "Agree to the Terms & Privacy Policy to continue.",
      ),
  })
  .superRefine(({ confirmPassword, password }, context) => {
    if (confirmPassword !== password) {
      context.addIssue({
        code: "custom",
        message: "Passwords must match.",
        path: ["confirmPassword"],
      });
    }
  });

export type SignupFormValues = z.infer<typeof signupSchema>;

export const SIGNUP_ACCOUNT_FIELDS = ["fullName", "username"] as const;

export const SIGNUP_CREDENTIAL_FIELDS = [
  "email",
  "password",
  "confirmPassword",
] as const;
