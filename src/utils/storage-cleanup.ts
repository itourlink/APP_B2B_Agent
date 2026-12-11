declare const __APP_BUILD_ID__: string | undefined;

const BUILD_ID_KEY = "app_build_id";
const SUPPORTED_LANGS = new Set(["vi", "en", "ru"]);
const STALE_STORAGE_KEYS = ["currency-storage", "company"];

/** Clear stale UI localStorage keys automatically when a new production build loads. */
export const cleanupStaleStorageOnNewBuild = () => {
  if (!import.meta.env.PROD || typeof window === "undefined") return;

  try {
    const currentBuildId =
      typeof __APP_BUILD_ID__ !== "undefined" ? __APP_BUILD_ID__ : "";
    if (!currentBuildId) return;

    const savedBuildId = localStorage.getItem(BUILD_ID_KEY);
    if (savedBuildId === currentBuildId) return;

    STALE_STORAGE_KEYS.forEach((key) => localStorage.removeItem(key));

    const savedLang = localStorage.getItem("i18nextLng");
    if (savedLang && !SUPPORTED_LANGS.has(savedLang)) {
      localStorage.removeItem("i18nextLng");
    }

    localStorage.setItem(BUILD_ID_KEY, currentBuildId);
  } catch {
    // Ignore storage access errors in restricted browser modes
  }
};

cleanupStaleStorageOnNewBuild();
