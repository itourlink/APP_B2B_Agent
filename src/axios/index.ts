import axios from "axios";
import type {
  AxiosInstance,
  AxiosResponse,
  InternalAxiosRequestConfig,
} from "axios";
import { ACCESS_TOKEN } from "@/utils/constants";

export const apiClient: AxiosInstance = axios.create({
  baseURL: import.meta.env.VITE_SERVER_URL,
  timeout: 60000,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem(ACCESS_TOKEN);
    const language = localStorage.getItem("i18nextLng") || "vi";

    config.headers = config.headers ?? {};

    config.headers["Accept-Language"] = language;

    if (token) {
      config.headers["Authorization"] = `Bearer ${token}`;
    }

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// tránh redirect nhiều lần
let isRedirecting = false;

// Normalize .NET XML-to-JSON empty objects ({}) to null to prevent React render crashes
const normalizeEmptyObjects = (value: unknown): unknown => {
  if (Array.isArray(value)) {
    return value.map(normalizeEmptyObjects);
  }

  if (
    value !== null &&
    typeof value === "object" &&
    Object.getPrototypeOf(value) === Object.prototype
  ) {
    const entries = Object.entries(value);
    if (entries.length === 0) return null;

    const normalized: Record<string, unknown> = {};
    for (const [key, val] of entries) {
      normalized[key] = normalizeEmptyObjects(val);
    }
    return normalized;
  }

  return value;
};

apiClient.interceptors.response.use(
  (response: AxiosResponse) => {
    return normalizeEmptyObjects(response.data) as any;
  },
  (error) => {

    const status = error.response?.status;

    if (status === 401 && !isRedirecting) {
      isRedirecting = true;

      localStorage.removeItem(ACCESS_TOKEN);

      window.location.href = `${import.meta.env.VITE_SERVER_URL}auth/login`;
    }

    return Promise.reject(error);
  }
);

export default apiClient;