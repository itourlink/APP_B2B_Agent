declare const __APP_BUILD_ID__: string | undefined;

const BUILD_ID_KEY = "app_build_id";
const RELOADED_BUILD_KEY = "app_reloaded_for_build";
const CHECK_THROTTLE_MS = 30_000;
const SUPPORTED_LANGS = new Set(["vi", "en", "ru"]);
const STALE_STORAGE_KEYS = ["currency-storage", "company"];

const getCurrentBuildId = () =>
  typeof __APP_BUILD_ID__ !== "undefined" ? __APP_BUILD_ID__ : "";

/** Clear stale UI localStorage keys automatically when a new production build loads. */
export const cleanupStaleStorageOnNewBuild = () => {
  if (!import.meta.env.PROD || typeof window === "undefined") return;

  try {
    const currentBuildId = getCurrentBuildId();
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

/** Poll version.json on load and tab focus so clients reload automatically after a new deploy. */
export const setupAutoUpdateCheck = () => {
  if (!import.meta.env.PROD || typeof window === "undefined") return;

  const currentBuildId = getCurrentBuildId();
  if (!currentBuildId) return;

  let lastCheckedAt = 0;

  const checkForNewBuild = async () => {
    const now = Date.now();
    if (now - lastCheckedAt < CHECK_THROTTLE_MS) return;
    lastCheckedAt = now;

    try {
      const response = await fetch(`/version.json?t=${now}`, {
        cache: "no-store",
      });
      if (!response.ok) return;

      const data = (await response.json()) as { buildId?: string };
      const serverBuildId = data?.buildId;
      if (!serverBuildId || serverBuildId === currentBuildId) return;

      // Guard against reload loops if the server/CDN still serves a cached index.html
      if (sessionStorage.getItem(RELOADED_BUILD_KEY) === serverBuildId) return;
      sessionStorage.setItem(RELOADED_BUILD_KEY, serverBuildId);
      window.location.reload();
    } catch {
      // Ignore network/parse errors during background version checks
    }
  };

  void checkForNewBuild();

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
      void checkForNewBuild();
    }
  });

  window.addEventListener("focus", () => {
    void checkForNewBuild();
  });
};

cleanupStaleStorageOnNewBuild();
setupAutoUpdateCheck();
