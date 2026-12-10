import { CONFIG } from "@/config-global";
import { baseUrlImage } from "@/locales";

const resolveImageUrl = (path: string | null | undefined, baseUrl: string) => {
  if (!path || typeof path !== "string" || path.trim() === "") return "/no-image.png";

  const trimmed = path.trim();
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return trimmed;
  }

  const normalizedBase = baseUrl.endsWith("/") ? baseUrl : `${baseUrl}/`;
  const cleanPath = trimmed.startsWith("/") ? trimmed.slice(1) : trimmed;
  const encodedPath = /%[0-9A-Fa-f]{2}/.test(cleanPath) ? cleanPath : encodeURI(cleanPath);
  return `${normalizedBase}${encodedPath}`;
};

export const getUrlImage = (path?: string | null) =>
  resolveImageUrl(path, baseUrlImage);

export const getUrlImageUp = (path?: string | null) =>
  resolveImageUrl(path, CONFIG.serverUrlSP);