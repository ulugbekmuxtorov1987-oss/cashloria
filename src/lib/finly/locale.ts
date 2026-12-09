import { UI_RU, UI_RU_PATTERNS } from "./ui-ru";
import type { LanguageCode } from "./types";

const escapePattern = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patterns = Object.entries(UI_RU_PATTERNS).sort(([a], [b]) => b.length - a.length).map(([source, target]) => ({
  expression: new RegExp(`^${source.split(/\{\d+\}/).map(escapePattern).join("([\\s\\S]*?)")}$`),
  target,
}));

/** Translate presentation copy only, preserving numbers and unknown/authored text. */
export function translateText(source: string, language: LanguageCode): string {
  if (language === "en" || !source) return source;
  const key = source.trim().replace(/\s+/g, " ");
  const exact = UI_RU[key];
  if (exact !== undefined) return source.replace(source.trim(), exact);
  for (const { expression, target } of patterns) {
    const match = expression.exec(source);
    if (match) return target.replace(/\{(\d+)\}/g, (_, index: string) => {
      const value = match[Number(index) + 1] ?? "";
      return UI_RU[value] ?? value;
    });
  }
  return source;
}

export function formatLocaleNumber(value: number, language: LanguageCode): string {
  return Number.isFinite(value)
    ? value.toLocaleString(language === "ru" ? "ru-RU" : "en-US", { maximumFractionDigits: 0 })
    : "—";
}