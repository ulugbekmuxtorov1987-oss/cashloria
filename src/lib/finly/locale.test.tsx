import { describe, expect, it } from "vitest";
import type { ReactElement } from "react";
import { localizePresentation } from "./i18n";
import { formatLocaleNumber, translateText } from "./locale";

describe("Russian interface translation", () => {
  it("translates shared navigation", () => {
    expect(translateText("My plan", "ru")).toBe("Мой план");
    expect(translateText("Learning path", "ru")).toBe("Учебный путь");
  });

  it("translates dynamic calculator results", () => {
    expect(translateText("Net worth: 12,000", "ru")).toBe("Чистый капитал: 12,000");
    expect(translateText("Debt-free in 18 months (1.5 yrs)", "ru")).toBe("Без долгов через 18 мес. (1.5 г.)");
  });

  it("preserves unknown user-authored text", () => {
    expect(translateText("My personal savings category", "ru")).toBe("My personal savings category");
  });

  it("keeps English select values while translating their labels", () => {
    const result = localizePresentation(<option>Needs</option>, "ru") as ReactElement<{ value: string; children: string }>;
    expect(result.props.value).toBe("Needs");
    expect(result.props.children).toBe("Необходимое");
  });

  it("does not translate input values", () => {
    const result = localizePresentation(<input value="Rent" aria-label="Category name" readOnly />, "ru") as ReactElement<{ value: string; "aria-label": string }>;
    expect(result.props.value).toBe("Rent");
    expect(result.props["aria-label"]).toBe("Название категории");
  });

  it("uses Russian number grouping", () => {
    expect(formatLocaleNumber(123456, "ru")).toBe((123456).toLocaleString("ru-RU"));
  });
});
