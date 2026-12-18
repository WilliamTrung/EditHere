import { createContext, useContext, useLayoutEffect, useMemo, type ReactNode } from 'react';
import type { GeneralPreferences } from '../bridge/types';
import en, { type MessageCatalog, type MessageKey } from './en';
import vi from './vi';

export const LANGUAGE_LABEL_KEYS = {
  system: 'settings.followSystem',
  en: 'settings.english',
  vi: 'settings.vietnamese',
} as const;

export type Locale = NonNullable<GeneralPreferences['effectiveLanguage']>;
type Value = string | number;
type Placeholders<Message extends string> =
  Message extends `${string}{${infer Name}}${infer Tail}` ? Name | Placeholders<Tail> : never;
type MessageArgs<Key extends MessageKey> =
  [Placeholders<(typeof en)[Key]>] extends [never]
    ? []
    : [values: Record<Placeholders<(typeof en)[Key]>, Value>];

export type Translate = <Key extends MessageKey>(key: Key, ...args: MessageArgs<Key>) => string;

const catalogs: Record<Locale, MessageCatalog> = { en, vi };
const documentLanguages: Record<Locale, string> = { en: 'en', vi: 'vi' };

export function normalizeLanguageCode(
  language: string | undefined,
): GeneralPreferences['language'] | undefined {
  if (language === 'system' || language === 'en' || language === 'vi') return language;
  if (language === 'zh_CN' || language === 'zh_TW' || language === 'zh-CN' || language === 'zh-TW') {
    return 'en';
  }
  return undefined;
}

export function normalizeEffectiveLanguage(
  effective: string | undefined,
): GeneralPreferences['effectiveLanguage'] | undefined {
  if (effective === 'en' || effective === 'vi') return effective;
  if (effective === 'zh_CN' || effective === 'zh_TW') return 'en';
  return undefined;
}

export function resolveLocale(
  language: GeneralPreferences['language'],
  effectiveLanguage: GeneralPreferences['effectiveLanguage'],
  browserLanguage: string,
): Locale {
  if (language === 'en' || language === 'vi') return language;
  if (effectiveLanguage === 'en' || effectiveLanguage === 'vi') return effectiveLanguage;
  const parts = browserLanguage.toLowerCase().split(/[-_]/);
  if (parts[0] === 'vi') return 'vi';
  return 'en';
}

export function createTranslator(locale: Locale): Translate {
  return (key, ...args) => {
    const values: Record<string, Value> | undefined = args[0];
    return catalogs[locale][key].replace(/\{(\w+)\}/g, (placeholder, name: string) =>
      values?.[name] === undefined ? placeholder : String(values[name]),
    );
  };
}

const I18nContext = createContext<Translate>(createTranslator('en'));

export function I18nProvider({ locale, viewTitle, children }: {
  locale: Locale;
  viewTitle: string;
  children: ReactNode;
}) {
  const t = useMemo(() => createTranslator(locale), [locale]);

  useLayoutEffect(() => {
    document.documentElement.lang = documentLanguages[locale];
    document.title = `${viewTitle} · EditHere`;
  }, [locale, viewTitle]);

  return <I18nContext.Provider value={t}>{children}</I18nContext.Provider>;
}

export function useI18n(): Translate {
  return useContext(I18nContext);
}