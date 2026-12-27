import { describe, expect, it } from "vitest";
import { usernameSchema } from "./username";

describe("profile usernames", () => {
  it("uses the same login for upper and lower case", () => {
    expect(usernameSchema.parse("  Temur_2021  ")).toBe("temur_2021");
  });
  it("rejects invalid username characters", () => {
    expect(usernameSchema.safeParse("name@example.com").success).toBe(false);
    expect(usernameSchema.safeParse("имя").success).toBe(false);
  });
  it("accepts only 3–24 characters starting with a letter", () => {
    expect(usernameSchema.safeParse("ab").success).toBe(false);
    expect(usernameSchema.safeParse("1name").success).toBe(false);
    expect(usernameSchema.safeParse("a".repeat(25)).success).toBe(false);
    expect(usernameSchema.parse("abc")).toBe("abc");
  });
});