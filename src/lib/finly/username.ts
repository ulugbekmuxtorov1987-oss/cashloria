import { z } from "zod";

export const normalizeUsername = (value: string) => value.trim().toLowerCase();
export const usernameSchema = z.string().transform(normalizeUsername).pipe(
  z.string().regex(/^[a-z][a-z0-9_]{2,23}$/, "Use 3–24 letters, numbers or underscores; start with a letter."),
);
export const usernameLoginSchema = z.object({
  username: usernameSchema,
  password: z.string().min(1).max(128),
});