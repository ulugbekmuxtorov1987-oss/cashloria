import { cloneElement, createContext, isValidElement, useContext, useEffect, useMemo, useState, type ReactElement, type ReactNode } from "react";
import { useProgress } from "./progress";
import type { LanguageCode } from "./types";
import { formatLocaleNumber, translateText } from "./locale";

const LanguageContext = createContext<LanguageCode | null>(null);
const COPY_PROPS = ["title", "label", "placeholder", "alt", "aria-label", "empty"] as const;

/** Localize React presentation trees before rendering; never mutate DOM or component state.
 * Inputs, option values, URLs, keys, event handlers and data objects stay unchanged.
 * Components that create their own copy use this same boundary on their returned tree.
 */
export function localizePresentation(node: ReactNode, language: LanguageCode): ReactNode {
  if (language === "en") return node;
  if (typeof node === "string") return translateText(node, language);
  if (Array.isArray(node)) return node.map(child => localizePresentation(child, language));
  if (!isValidElement<Record<string, unknown>>(node)) return node;
  if (node.props['translate'] === "no" || node.props['data-user-content']) return node;
  const props: Record<string, unknown> = {};
  for (const key of COPY_PROPS) {
    const value = node.props[key];
    if (typeof value === "string") props[key] = translateText(value, language);
  }
  if (node.type !== "input" && node.type !== "textarea" && node.type !== "script" && node.type !== "style") {
    const children = node.props['children'] as ReactNode;
    // Native options without explicit values must keep their original machine value.
    if (node.type === "option" && node.props['value'] === undefined && typeof children === "string") {
      props['value'] = children;
    }
    props['children'] = localizePresentation(children, language);
  }
  return cloneElement(node as ReactElement<Record<string, unknown>>, props);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const { state } = useProgress();
  useEffect(() => { document.documentElement.lang = state.language; }, [state.language]);
  return <LanguageContext.Provider value={state.language}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const contextLanguage = useContext(LanguageContext);
  const [fallbackLanguage, setFallbackLanguage] = useState<LanguageCode>("en");
  useEffect(() => {
    // Root error/not-found boundaries may be outside the progress provider.
    if (contextLanguage !== null) return;
    try {
      const saved: unknown = JSON.parse(localStorage.getItem("finly.progress.v1") ?? "null");
      if (typeof saved === "object" && saved !== null && "language" in saved && saved.language === "ru") {
        setFallbackLanguage("ru");
      }
    } catch { /* An unavailable/corrupted preference falls back to English. */ }
  }, [contextLanguage]);
  const language = contextLanguage ?? fallbackLanguage;
  return useMemo(() => ({
    language,
    locale: language === "ru" ? "ru-RU" : "en-US",
    t: (copy: string) => translateText(copy, language),
    localize: (node: ReactNode) => localizePresentation(node, language),
    number: (value: number) => formatLocaleNumber(value, language),
  }), [language]);
}