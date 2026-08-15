const defaultApiBaseUrl = "http://localhost:4000/api";

function buildRealtimeBaseUrl(baseUrl: string) {
  const normalizedApiUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  const url = new URL(normalizedApiUrl);

  url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
  url.pathname = url.pathname.replace(/\/api$/, "/ws");

  return url.toString();
}

export const apiConfig = {
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? defaultApiBaseUrl,
  realtimeBaseUrl: buildRealtimeBaseUrl(
    import.meta.env.VITE_API_BASE_URL ?? defaultApiBaseUrl,
  ),
};
