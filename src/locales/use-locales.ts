import dayjs from "dayjs";
import { useCallback } from "react";
import { useTranslation } from "react-i18next";

import { allLangs } from "./all-langs";
import { fallbackLng } from "./config-locales";

import type { LanguageValue } from "./config-locales";

// ----------------------------------------------------------------------

export function useTranslate(ns?: string) {
  const { t, i18n } = useTranslation(ns);

  const fallback = allLangs.filter((lang) => lang.value === fallbackLng)[0];

  const resolvedCode = (
    i18n.resolvedLanguage ||
    i18n.language ||
    fallbackLng
  ).split("-")[0];

  const currentLang = allLangs.find((lang) => lang.value === resolvedCode);

  const onChangeLang = useCallback(
    async (newLang: LanguageValue) => {
      await i18n.changeLanguage(newLang);

      try {
        const nextLang = allLangs.find((lang) => lang.value === newLang);
        if (nextLang) {
          dayjs.locale(nextLang.adapterLocale);
        }
      } catch (error) {
        console.error(error);
      }
    },
    [i18n]
  );

  return {
    t,
    i18n,
    onChangeLang,
    currentLang: currentLang ?? fallback,
  };
}
