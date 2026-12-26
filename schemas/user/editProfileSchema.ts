import { z } from "zod";
import { normalizeInstagramHandle } from "utils/profile/instagramHandle";

export const EDIT_PROFILE_FULL_NAME_MAX_LENGTH = 80;
export const EDIT_PROFILE_BIO_MAX_LENGTH = 150;
export const INVALID_INSTAGRAM_HANDLE = "Enter a valid Instagram username";

export const editProfileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(
      1,
      `Display name must be 1-${EDIT_PROFILE_FULL_NAME_MAX_LENGTH} characters`,
    )
    .max(
      EDIT_PROFILE_FULL_NAME_MAX_LENGTH,
      `Display name must be 1-${EDIT_PROFILE_FULL_NAME_MAX_LENGTH} characters`,
    ),
  instagramHandle: z
    .string()
    .trim()
    .refine(
      (value) => value === "" || normalizeInstagramHandle(value) !== null,
      {
        message: INVALID_INSTAGRAM_HANDLE,
      },
    )
    .transform((value) => normalizeInstagramHandle(value) ?? ""),
  bio: z
    .string()
    .max(
      EDIT_PROFILE_BIO_MAX_LENGTH,
      `Bio must be ${EDIT_PROFILE_BIO_MAX_LENGTH} characters or less`,
    )
    .transform((value) => value.trim()),
});

export type EditProfileFormValues = z.infer<typeof editProfileSchema>;
