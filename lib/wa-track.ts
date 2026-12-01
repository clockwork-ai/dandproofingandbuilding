/**
 * WhatsApp source tags, ad-visit memory, and Plausible event payloads.
 * No network, no DOM. The page script in client/track.ts applies this.
 */

export const AD_STORAGE_KEY = "dp-ad-visit";
export const WHATSAPP_NUMBER = "447587415299";
export const CHATBOT_PREFILL = "Hi Dale, I found you online. I'm after a quote for: ";

export const DRONE_FORM_NEUTRAL = "Hi Dale, I'd like a free drone roof survey.";
export const DRONE_FORM_AD = "Hi Dale, I'd like a free drone roof survey (from your Facebook ad).";
export const DRONE_BUTTON_NEUTRAL = "Hi Dale, I'd like a free drone roof survey. My postcode is: ";
export const DRONE_BUTTON_AD = "Hi Dale, I'd like a free drone roof survey (from your Facebook ad). My postcode is: ";

const REF_PATTERN = /\s*\(ref: [^)]*\)/g;
const FACEBOOK_SOURCES = new Set(["facebook", "fb", "meta", "instagram", "ig"]);

export type KeyValueStore = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
};

export type ControlKind = "whatsapp" | "tel" | "form";

export type TrackEvent = {
  name: string;
  props: Record<string, string>;
};

/** A Facebook ad visit: a real fbclid, or utm_source of facebook, fb, meta, instagram or ig. */
export function searchHasAdSource(search: string): boolean {
  const raw = search.startsWith("?") ? search.slice(1) : search;
  const params = new URLSearchParams(raw);
  const fbclid = params.get("fbclid");
  if (fbclid && fbclid.trim()) return true;
  const utm = params.get("utm_source");
  if (!utm) return false;
  return FACEBOOK_SOURCES.has(utm.trim().toLowerCase());
}

/** True when this URL, or an earlier page in this tab, was a Facebook ad visit. Only that result is stored. */
export function rememberAdVisit(search: string, store: KeyValueStore): boolean {
  if (searchHasAdSource(search)) {
    try {
      store.setItem(AD_STORAGE_KEY, "1");
    } catch {
      /* private browsing */
    }
    return true;
  }
  try {
    return store.getItem(AD_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function pageSlug(pathname: string): string {
  let path = (pathname || "/").split("?")[0]?.split("#")[0] ?? "/";
  try {
    path = decodeURIComponent(path);
  } catch {
    /* keep the raw path */
  }
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  if (path.endsWith("/index.html")) path = path.slice(0, -"/index.html".length) || "/";
  else if (path.endsWith(".html")) path = path.slice(0, -".html".length);
  if (path === "" || path === "/") return "home";
  const slug = path
    .replace(/^\/+/, "")
    .replace(/[^a-z0-9]+/gi, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
  return slug || "home";
}

/** Path sent to Plausible. Query strings stay out so ad clicks do not split the page. */
export function pagePath(pathname: string): string {
  let path = (pathname || "/").split("?")[0]?.split("#")[0] ?? "/";
  if (!path.startsWith("/")) path = `/${path}`;
  if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
  if (path === "/index.html") return "/";
  return path || "/";
}

export function refTag(pathname: string, button: string): string {
  if (button === "free-drone-form") return "(ref: drone-form)";
  if (button === "free-drone-button") return "(ref: drone-button)";
  const slug = pathname ? pageSlug(pathname) : "";
  const id = slug ? `${slug}-${button}` : button;
  return `(ref: ${id})`;
}

/** Tag goes first, so it never sits between the prompt and what the visitor types. */
export function withRef(text: string, pathname: string, button: string): string {
  const tag = refTag(pathname, button);
  const without = text.replace(REF_PATTERN, "");
  const trailing = /\s$/.test(without);
  const core = without.trim();
  if (!core) return tag;
  return trailing ? `${tag} ${core} ` : `${tag} ${core}`;
}

export function droneFormOpening(fromAd: boolean): string {
  return fromAd ? DRONE_FORM_AD : DRONE_FORM_NEUTRAL;
}

export function droneButtonOpening(fromAd: boolean): string {
  return fromAd ? DRONE_BUTTON_AD : DRONE_BUTTON_NEUTRAL;
}

export function whatsAppHref(text: string): string {
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
}

/** Static chatbot link. The page script swaps the tag for the page the visitor is on. */
export function chatbotWhatsAppHref(): string {
  return whatsAppHref(withRef(CHATBOT_PREFILL, "", "chatbot"));
}

export function isWhatsAppHref(href: string): boolean {
  try {
    const url = new URL(href, "https://dandproofingandbuilding.co.uk");
    return url.protocol === "https:" && (url.hostname === "wa.me" || url.hostname === "api.whatsapp.com");
  } catch {
    return false;
  }
}

export function isTelHref(href: string): boolean {
  return href.trim().toLowerCase().startsWith("tel:");
}

/** True for the emergency banner and the emergency row in the phone menu. */
export function emergencyClass(className: string): boolean {
  return /(?:^|[\s_-])emg(?:[\s_-]|$)/.test(className);
}

export function formControlId(pathname: string, formId: string, markers: readonly string[]): string {
  if (markers.includes("chat") || formId === "cw-form") return "chatbot";
  if (pageSlug(pathname) === "free-drone-survey") return "free-drone-form";
  if (formId === "quoteForm") return "quote-form";
  return formId || "form";
}

export function controlId(
  pathname: string,
  kind: ControlKind,
  markers: readonly string[],
  text = "",
  formId = "",
): string {
  if (kind === "form") return formControlId(pathname, formId, markers);
  if (markers.includes("chat")) return "chatbot";
  if (markers.includes("emergency")) return "emergency-banner";
  if (markers.includes("callbar")) return "callbar";
  if (markers.includes("header") || markers.includes("menu")) return "header";
  if (pageSlug(pathname) === "free-drone-survey") {
    return kind === "tel" ? "free-drone-call" : "free-drone-button";
  }
  if (kind === "whatsapp" && (markers.includes("info") || /photo/i.test(text))) return "contact-photo";
  if (markers.includes("footer")) return "footer";
  if (markers.includes("band")) return "band";
  if (markers.includes("hero")) return "hero";
  if (kind === "tel") return "call";
  return "whatsapp";
}

export function tagMessage(text: string, pathname: string, button: string, fromAd = false): string {
  const lines = text.split("\n");
  let first = lines[0] ?? "";
  if (button === "free-drone-form" || button === "free-drone-button") {
    const opening = button === "free-drone-form" ? droneFormOpening(fromAd) : droneButtonOpening(fromAd);
    if (!first.trim() || first.includes("free drone roof survey")) first = opening;
  }
  if (!first.trim()) first = button === "chatbot" ? CHATBOT_PREFILL : "Hi Dale.";
  lines[0] = withRef(first, pathname, button);
  return lines.join("\n");
}

export function tagWhatsAppHref(href: string, pathname: string, button: string, fromAd = false): string {
  const url = new URL(href, "https://dandproofingandbuilding.co.uk");
  const text = url.searchParams.get("text") ?? "";
  const tagged = tagMessage(text, pathname, button, fromAd);
  const phone = url.pathname.replace(/^\/+/, "");
  return `https://${url.hostname}/${phone}?text=${encodeURIComponent(tagged)}`;
}

export function whatsappEvent(button: string, pathname: string): TrackEvent {
  return { name: "WhatsApp Click", props: { button, page: pagePath(pathname) } };
}

export function callEvent(button: string, pathname: string): TrackEvent {
  return { name: "Call Click", props: { button, page: pagePath(pathname) } };
}

export function formEvent(form: string, pathname: string): TrackEvent {
  return { name: "Form Submit", props: { form, page: pagePath(pathname) } };
}
