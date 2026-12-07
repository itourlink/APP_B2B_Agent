// ----------------------------------------------------------------------

export type LanguageValue = "en" | "vi" | "ru";

export const fallbackLng = "en";
export const languages = ["en", "vi", "ru"];
export const defaultNS = "common";
export const cookieName = "i18next";

// ----------------------------------------------------------------------

export function i18nOptions(lng = fallbackLng, ns = defaultNS) {
  return {
    // debug: true,
    lng,
    fallbackLng,
    ns,
    defaultNS,
    fallbackNS: defaultNS,
    supportedLngs: languages,
    react: {
      useSuspense: false,
    },
  };
}

// ----------------------------------------------------------------------

export const changeLangMessages: Record<
  LanguageValue,
  { success: string; error: string; loading: string }
> = {
  en: {
    success: "Language has been changed!",
    error: "Error changing language!",
    loading: "Loading...",
  },
  vi: {
    success: "Ngôn ngữ đã được thay đổi!",
    error: "Lỗi khi thay đổi ngôn ngữ!",
    loading: "Đang tải...",
  },
  ru: {
    success: "Язык успешно изменен!",
    error: "Ошибка при смене языка!",
    loading: "Загрузка...",
  },
};

export const baseUrlImage = "https://api.itourlink.com"
