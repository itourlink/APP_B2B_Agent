import i18next from "i18next";
import resourcesToBackend from "i18next-resources-to-backend";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next, I18nextProvider as Provider } from "react-i18next";

// import { LANGUAGE } from "@/utils/constants";

import { i18nOptions, fallbackLng, languages } from "./config-locales";

// ----------------------------------------------------------------------

const rawLng = localStorage.getItem("i18nextLng")?.split("-")[0];
const lng = rawLng && languages.includes(rawLng) ? rawLng : fallbackLng;
if (localStorage.getItem("i18nextLng") !== lng) {
  localStorage.setItem("i18nextLng", lng);
}

i18next
  .use(LanguageDetector)
  .use(initReactI18next)
  .use(
    resourcesToBackend(
      (lang: string, ns: string) => import(`./langs/${lang}/${ns}.json`)
    )
  )
  .init({
    ...i18nOptions(lng),
    detection: {
      order: ["localStorage"],
      caches: ["localStorage"],
    },
  });

// ----------------------------------------------------------------------

type Props = {
  children: React.ReactNode;
};

export function I18nProvider({ children }: Readonly<Props>) {
  return <Provider i18n={i18next}>{children}</Provider>;
}
