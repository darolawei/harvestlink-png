export type CustomFetchOptions = RequestInit & {
  responseType?: "json" | "text" | "blob" | "auto";
};

export type ErrorType<T = unknown> = ApiError<T>;

export type BodyType<T> = T;

export type AuthTokenGetter = () => Promise<string | null> | string | null;

const NO_BODY_STATUS = new Set([204, 205, 304]);
const DEFAULT_JSON_ACCEPT = "application/json, application/problem+json";

// ---------------------------------------------------------------------------
// Module-level configuration
// ---------------------------------------------------------------------------

let _baseUrl: string | null = null;
let _authTokenGetter: AuthTokenGetter | null = null;

type DemoUserRole = "farmer" | "buyer" | "officer";

const demoUsers = {
  farmer: { id: 1, username: "farmer", email: "farmer@harvestlink.demo", role: "farmer", displayName: "Demo Farmer", region: "Highlands" },
  buyer: { id: 2, username: "buyer", email: "buyer@harvestlink.demo", role: "buyer", displayName: "Demo Buyer", region: "National Capital District" },
  officer: { id: 3, username: "officer", email: "officer@harvestlink.demo", role: "officer", displayName: "Demo Officer", region: "Morobe Province" },
} as const;

const demoFarmers = [
  { id: 1, name: "Meri Kila", region: "Highlands", village: "Mt Hagen", phone: "+675 7000 1001", cropTypes: ["Sweet Potato", "Coffee"], bio: "Smallholder farmer supplying root crops and parchment coffee.", createdAt: "2026-05-10T08:00:00.000Z" },
  { id: 2, name: "John Wari", region: "Momase", village: "Lae", phone: "+675 7000 1002", cropTypes: ["Taro", "Bananas"], bio: "Family farm focused on fresh produce for urban buyers.", createdAt: "2026-05-14T08:00:00.000Z" },
  { id: 3, name: "Lina ToBaining", region: "New Guinea Islands", village: "Kokopo", phone: "+675 7000 1003", cropTypes: ["Cocoa", "Cassava"], bio: "Cocoa and food crop producer with regular market access.", createdAt: "2026-05-21T08:00:00.000Z" },
];

const demoListings = [
  { id: 1, farmerId: 1, farmerName: "Meri Kila", cropType: "Sweet Potato", quantityKg: 180, pricePerKg: 2.8, region: "Highlands", village: "Mt Hagen", description: "Fresh kaukau harvested this week, packed in bags.", status: "available", harvestDate: "2026-06-20", createdAt: "2026-06-20T07:30:00.000Z" },
  { id: 2, farmerId: 2, farmerName: "John Wari", cropType: "Taro", quantityKg: 95, pricePerKg: 4.1, region: "Momase", village: "Lae", description: "Good quality taro ready for city buyers.", status: "available", harvestDate: "2026-06-19", createdAt: "2026-06-19T06:45:00.000Z" },
  { id: 3, farmerId: 3, farmerName: "Lina ToBaining", cropType: "Cocoa", quantityKg: 70, pricePerKg: 7.2, region: "New Guinea Islands", village: "Kokopo", description: "Dry cocoa beans available for bulk buyer pickup.", status: "available", harvestDate: "2026-06-18", createdAt: "2026-06-18T08:15:00.000Z" },
];

const demoPrices = [
  { id: 1, cropType: "Sweet Potato", pricePerKg: 3.2, market: "Port Moresby - Gordons", trend: "up", updatedAt: "2026-06-21T00:00:00.000Z" },
  { id: 2, cropType: "Sweet Potato", pricePerKg: 2.4, market: "Mt Hagen", trend: "stable", updatedAt: "2026-06-21T00:00:00.000Z" },
  { id: 3, cropType: "Taro", pricePerKg: 4.5, market: "Lae Main Market", trend: "up", updatedAt: "2026-06-21T00:00:00.000Z" },
  { id: 4, cropType: "Bananas", pricePerKg: 2.9, market: "Port Moresby - Boroko", trend: "down", updatedAt: "2026-06-21T00:00:00.000Z" },
  { id: 5, cropType: "Coffee", pricePerKg: 8.5, market: "Goroka Market", trend: "up", updatedAt: "2026-06-21T00:00:00.000Z" },
  { id: 6, cropType: "Cocoa", pricePerKg: 7.2, market: "Kokopo Export Gate", trend: "up", updatedAt: "2026-06-21T00:00:00.000Z" },
];

const demoWeatherAlerts = [
  { id: 1, region: "Highlands", alertType: "Heavy Rain", severity: "medium", message: "Expect wet roads and possible transport delays for fresh produce.", issuedAt: "2026-06-21T00:00:00.000Z", expiresAt: null },
  { id: 2, region: "Momase", alertType: "Heat Stress", severity: "low", message: "Move soft produce early morning to reduce spoilage.", issuedAt: "2026-06-21T00:00:00.000Z", expiresAt: null },
];

function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  return window.location.hostname.endsWith("github.io") || window.location.search.includes("demo=1");
}

function getDemoUser() {
  const storedRole = window.localStorage.getItem("harvestlink-demo-role") as DemoUserRole | null;
  const role = storedRole && storedRole in demoUsers ? storedRole : "farmer";
  return demoUsers[role];
}

function parseJsonBodyFromInit(init: RequestInit): Record<string, unknown> {
  if (typeof init.body !== "string" || !looksLikeJson(init.body)) return {};
  try {
    return JSON.parse(init.body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function dataDrivenAdvice(body: Record<string, unknown>) {
  const cropType = String(body.cropType ?? "Sweet Potato");
  const quantityKg = Number(body.quantityKg ?? 100);
  const region = String(body.region ?? "PNG");
  const matches = demoPrices.filter((price) => price.cropType.toLowerCase().includes(cropType.toLowerCase()));
  const ranked = (matches.length > 0 ? matches : demoPrices).slice().sort((a, b) => b.pricePerKg - a.pricePerKg);
  const best = ranked[0];

  return {
    recommendation: `Demo market records show the strongest ${cropType} return at ${best.market} around K${best.pricePerKg.toFixed(2)}/kg. Compare transport from ${region} before choosing a distant market.`,
    estimatedRevenue: Number((quantityKg * best.pricePerKg).toFixed(2)),
    bestMarkets: ranked.slice(0, 3).map((price) => price.market),
    optimalTiming: best.trend === "up" ? `Sell early while ${best.market} is trending up.` : "Sell early morning on main market days.",
    transportTips: "Pack produce carefully, confirm freight cost first, and avoid long delays in heat or heavy rain.",
  };
}

function demoResponse(input: RequestInfo | URL, init: RequestInit): unknown {
  const url = new URL(resolveUrl(input), "https://demo.harvestlink.local");
  const path = url.pathname;
  const method = resolveMethod(input, init.method);
  const body = parseJsonBodyFromInit(init);

  if (path === "/api/healthz") return { status: "ok" };
  if (path === "/api/auth/me") return getDemoUser();
  if (path === "/api/auth/logout") return { ok: true };
  if (path === "/api/auth/login") {
    const username = String(body.username ?? "").toLowerCase();
    const role = username.includes("buyer") ? "buyer" : username.includes("officer") ? "officer" : "farmer";
    window.localStorage.setItem("harvestlink-demo-role", role);
    return demoUsers[role];
  }
  if (path === "/api/auth/register") {
    const role = body.role === "buyer" || body.role === "officer" ? body.role : "farmer";
    window.localStorage.setItem("harvestlink-demo-role", role);
    return { ...demoUsers[role], displayName: String(body.displayName ?? demoUsers[role].displayName), region: String(body.region ?? demoUsers[role].region) };
  }
  if (path === "/api/farmers" && method === "GET") return demoFarmers;
  if (path === "/api/farmers" && method === "POST") return { id: 99, ...body, cropTypes: Array.isArray(body.cropTypes) ? body.cropTypes : [], createdAt: new Date().toISOString() };
  if (path.startsWith("/api/farmers/")) return demoFarmers.find((farmer) => String(farmer.id) === path.split("/").pop()) ?? demoFarmers[0];
  if (path === "/api/listings" && method === "GET") {
    const crop = url.searchParams.get("crop_type");
    const region = url.searchParams.get("region");
    const status = url.searchParams.get("status");
    return demoListings.filter((listing) =>
      (!crop || listing.cropType === crop) &&
      (!region || listing.region === region) &&
      (!status || listing.status === status)
    );
  }
  if (path === "/api/listings" && method === "POST") {
    const farmer = demoFarmers.find((item) => item.id === Number(body.farmerId)) ?? demoFarmers[0];
    return { id: 99, farmerName: farmer.name, status: "available", createdAt: new Date().toISOString(), ...body };
  }
  if (path.startsWith("/api/listings/") && method === "PATCH") {
    const listing = demoListings.find((item) => String(item.id) === path.split("/").pop()) ?? demoListings[0];
    return { ...listing, ...body };
  }
  if (path === "/api/market-prices") return demoPrices;
  if (path === "/api/weather-alerts") return demoWeatherAlerts;
  if (path === "/api/ai/diagnose") {
    const cropType = String(body.cropType ?? "crop");
    return {
      disease: `Demo diagnosis for ${cropType}`,
      confidence: "Medium",
      symptoms_matched: ["Leaf discoloration", "Reduced plant vigor"],
      treatment: "Remove badly affected leaves, improve drainage, and ask an extension officer before applying treatment.",
      prevention: "Use clean planting material, rotate crops, and inspect plants weekly.",
      urgency: "medium",
      seek_expert: true,
    };
  }
  if (path === "/api/ai/market-advice") return dataDrivenAdvice(body);
  if (path === "/api/impact/stats") return { totalFarmers: 128, activeListings: 37, totalKgConnected: 18450, avgPriceImprovement: 18.5, regionsServed: 5, diagnosesCompleted: 214, weeklyGrowth: 12.3 };
  if (path === "/api/impact/recent-activity") {
    return [
      { id: 1, type: "listing_created", description: "Meri Kila listed 180kg Sweet Potato", region: "Highlands", createdAt: "2026-06-21T00:00:00.000Z" },
      { id: 2, type: "price_alert", description: "Taro prices rising at Lae Main Market", region: "Momase", createdAt: "2026-06-20T22:00:00.000Z" },
      { id: 3, type: "diagnosis_completed", description: "AI crop diagnosis completed for banana leaves", region: "Southern", createdAt: "2026-06-20T20:00:00.000Z" },
    ];
  }

  return {};
}

/**
 * Set a base URL that is prepended to every relative request URL
 * (i.e. paths that start with `/`).
 *
 * Useful for Expo bundles that need to call a remote API server.
 * Pass `null` to clear the base URL.
 */
export function setBaseUrl(url: string | null): void {
  _baseUrl = url ? url.replace(/\/+$/, "") : null;
}

/**
 * Register a getter that supplies a bearer auth token.  Before every fetch
 * the getter is invoked; when it returns a non-null string, an
 * `Authorization: Bearer <token>` header is attached to the request.
 *
 * Useful for Expo bundles making token-gated API calls.
 * Pass `null` to clear the getter.
 *
 * NOTE: This function should never be used in web applications where session
 * token cookies are automatically associated with API calls by the browser.
 */
export function setAuthTokenGetter(getter: AuthTokenGetter | null): void {
  _authTokenGetter = getter;
}

function isRequest(input: RequestInfo | URL): input is Request {
  return typeof Request !== "undefined" && input instanceof Request;
}

function resolveMethod(input: RequestInfo | URL, explicitMethod?: string): string {
  if (explicitMethod) return explicitMethod.toUpperCase();
  if (isRequest(input)) return input.method.toUpperCase();
  return "GET";
}

// Use loose check for URL — some runtimes (e.g. React Native) polyfill URL
// differently, so `instanceof URL` can fail.
function isUrl(input: RequestInfo | URL): input is URL {
  return typeof URL !== "undefined" && input instanceof URL;
}

function applyBaseUrl(input: RequestInfo | URL): RequestInfo | URL {
  if (!_baseUrl) return input;
  const url = resolveUrl(input);
  // Only prepend to relative paths (starting with /)
  if (!url.startsWith("/")) return input;

  const absolute = `${_baseUrl}${url}`;
  if (typeof input === "string") return absolute;
  if (isUrl(input)) return new URL(absolute);
  return new Request(absolute, input as Request);
}

function resolveUrl(input: RequestInfo | URL): string {
  if (typeof input === "string") return input;
  if (isUrl(input)) return input.toString();
  return input.url;
}

function mergeHeaders(...sources: Array<HeadersInit | undefined>): Headers {
  const headers = new Headers();

  for (const source of sources) {
    if (!source) continue;
    new Headers(source).forEach((value, key) => {
      headers.set(key, value);
    });
  }

  return headers;
}

function getMediaType(headers: Headers): string | null {
  const value = headers.get("content-type");
  return value ? value.split(";", 1)[0].trim().toLowerCase() : null;
}

function isJsonMediaType(mediaType: string | null): boolean {
  return mediaType === "application/json" || Boolean(mediaType?.endsWith("+json"));
}

function isTextMediaType(mediaType: string | null): boolean {
  return Boolean(
    mediaType &&
      (mediaType.startsWith("text/") ||
        mediaType === "application/xml" ||
        mediaType === "text/xml" ||
        mediaType.endsWith("+xml") ||
        mediaType === "application/x-www-form-urlencoded"),
  );
}

// Use strict equality: in browsers, `response.body` is `null` when the
// response genuinely has no content.  In React Native, `response.body` is
// always `undefined` because the ReadableStream API is not implemented —
// even when the response carries a full payload readable via `.text()` or
// `.json()`.  Loose equality (`== null`) matches both `null` and `undefined`,
// which causes every React Native response to be treated as empty.
function hasNoBody(response: Response, method: string): boolean {
  if (method === "HEAD") return true;
  if (NO_BODY_STATUS.has(response.status)) return true;
  if (response.headers.get("content-length") === "0") return true;
  if (response.body === null) return true;
  return false;
}

function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

function looksLikeJson(text: string): boolean {
  const trimmed = text.trimStart();
  return trimmed.startsWith("{") || trimmed.startsWith("[");
}

function getStringField(value: unknown, key: string): string | undefined {
  if (!value || typeof value !== "object") return undefined;

  const candidate = (value as Record<string, unknown>)[key];
  if (typeof candidate !== "string") return undefined;

  const trimmed = candidate.trim();
  return trimmed === "" ? undefined : trimmed;
}

function truncate(text: string, maxLength = 300): string {
  return text.length > maxLength ? `${text.slice(0, maxLength - 1)}…` : text;
}

function buildErrorMessage(response: Response, data: unknown): string {
  const prefix = `HTTP ${response.status} ${response.statusText}`;

  if (typeof data === "string") {
    const text = data.trim();
    return text ? `${prefix}: ${truncate(text)}` : prefix;
  }

  const title = getStringField(data, "title");
  const detail = getStringField(data, "detail");
  const message =
    getStringField(data, "message") ??
    getStringField(data, "error_description") ??
    getStringField(data, "error");

  if (title && detail) return `${prefix}: ${title} — ${detail}`;
  if (detail) return `${prefix}: ${detail}`;
  if (message) return `${prefix}: ${message}`;
  if (title) return `${prefix}: ${title}`;

  return prefix;
}

export class ApiError<T = unknown> extends Error {
  readonly name = "ApiError";
  readonly status: number;
  readonly statusText: string;
  readonly data: T | null;
  readonly headers: Headers;
  readonly response: Response;
  readonly method: string;
  readonly url: string;

  constructor(
    response: Response,
    data: T | null,
    requestInfo: { method: string; url: string },
  ) {
    super(buildErrorMessage(response, data));
    Object.setPrototypeOf(this, new.target.prototype);

    this.status = response.status;
    this.statusText = response.statusText;
    this.data = data;
    this.headers = response.headers;
    this.response = response;
    this.method = requestInfo.method;
    this.url = response.url || requestInfo.url;
  }
}

export class ResponseParseError extends Error {
  readonly name = "ResponseParseError";
  readonly status: number;
  readonly statusText: string;
  readonly headers: Headers;
  readonly response: Response;
  readonly method: string;
  readonly url: string;
  readonly rawBody: string;
  readonly cause: unknown;

  constructor(
    response: Response,
    rawBody: string,
    cause: unknown,
    requestInfo: { method: string; url: string },
  ) {
    super(
      `Failed to parse response from ${requestInfo.method} ${response.url || requestInfo.url} ` +
        `(${response.status} ${response.statusText}) as JSON`,
    );
    Object.setPrototypeOf(this, new.target.prototype);

    this.status = response.status;
    this.statusText = response.statusText;
    this.headers = response.headers;
    this.response = response;
    this.method = requestInfo.method;
    this.url = response.url || requestInfo.url;
    this.rawBody = rawBody;
    this.cause = cause;
  }
}

async function parseJsonBody(
  response: Response,
  requestInfo: { method: string; url: string },
): Promise<unknown> {
  const raw = await response.text();
  const normalized = stripBom(raw);

  if (normalized.trim() === "") {
    return null;
  }

  try {
    return JSON.parse(normalized);
  } catch (cause) {
    throw new ResponseParseError(response, raw, cause, requestInfo);
  }
}

async function parseErrorBody(response: Response, method: string): Promise<unknown> {
  if (hasNoBody(response, method)) {
    return null;
  }

  const mediaType = getMediaType(response.headers);

  // Fall back to text when blob() is unavailable (e.g. some React Native builds).
  if (mediaType && !isJsonMediaType(mediaType) && !isTextMediaType(mediaType)) {
    return typeof response.blob === "function" ? response.blob() : response.text();
  }

  const raw = await response.text();
  const normalized = stripBom(raw);
  const trimmed = normalized.trim();

  if (trimmed === "") {
    return null;
  }

  if (isJsonMediaType(mediaType) || looksLikeJson(normalized)) {
    try {
      return JSON.parse(normalized);
    } catch {
      return raw;
    }
  }

  return raw;
}

function inferResponseType(response: Response): "json" | "text" | "blob" {
  const mediaType = getMediaType(response.headers);

  if (isJsonMediaType(mediaType)) return "json";
  if (isTextMediaType(mediaType) || mediaType == null) return "text";
  return "blob";
}

async function parseSuccessBody(
  response: Response,
  responseType: "json" | "text" | "blob" | "auto",
  requestInfo: { method: string; url: string },
): Promise<unknown> {
  if (hasNoBody(response, requestInfo.method)) {
    return null;
  }

  const effectiveType =
    responseType === "auto" ? inferResponseType(response) : responseType;

  switch (effectiveType) {
    case "json":
      return parseJsonBody(response, requestInfo);

    case "text": {
      const text = await response.text();
      return text === "" ? null : text;
    }

    case "blob":
      if (typeof response.blob !== "function") {
        throw new TypeError(
          "Blob responses are not supported in this runtime. " +
            "Use responseType \"json\" or \"text\" instead.",
        );
      }
      return response.blob();
  }
}

export async function customFetch<T = unknown>(
  input: RequestInfo | URL,
  options: CustomFetchOptions = {},
): Promise<T> {
  input = applyBaseUrl(input);
  const { responseType = "auto", headers: headersInit, ...init } = options;

  const method = resolveMethod(input, init.method);

  if (isDemoMode() && resolveUrl(input).startsWith("/api")) {
    return demoResponse(input, { ...init, method }) as T;
  }

  if (init.body != null && (method === "GET" || method === "HEAD")) {
    throw new TypeError(`customFetch: ${method} requests cannot have a body.`);
  }

  const headers = mergeHeaders(isRequest(input) ? input.headers : undefined, headersInit);

  if (
    typeof init.body === "string" &&
    !headers.has("content-type") &&
    looksLikeJson(init.body)
  ) {
    headers.set("content-type", "application/json");
  }

  if (responseType === "json" && !headers.has("accept")) {
    headers.set("accept", DEFAULT_JSON_ACCEPT);
  }

  // Attach bearer token when an auth getter is configured and no
  // Authorization header has been explicitly provided.
  if (_authTokenGetter && !headers.has("authorization")) {
    const token = await _authTokenGetter();
    if (token) {
      headers.set("authorization", `Bearer ${token}`);
    }
  }

  const requestInfo = { method, url: resolveUrl(input) };

  const response = await fetch(input, { ...init, method, headers, credentials: "include" });

  if (!response.ok) {
    const errorData = await parseErrorBody(response, method);
    throw new ApiError(response, errorData, requestInfo);
  }

  return (await parseSuccessBody(response, responseType, requestInfo)) as T;
}
