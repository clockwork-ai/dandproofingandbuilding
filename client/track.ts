/**
 * One delegated listener for WhatsApp clicks, phone clicks and form submits.
 * The build injects this on every page except the Search Console file.
 */
import {
  callEvent,
  controlId,
  droneFormOpening,
  emergencyClass,
  formControlId,
  formEvent,
  isTelHref,
  isWhatsAppHref,
  rememberAdVisit,
  searchHasAdSource,
  tagWhatsAppHref,
  whatsappEvent,
  type ControlKind,
} from "../lib/wa-track.ts";

type Plausible = ((event: string, options?: { props?: Record<string, string> }) => void) & {
  q?: unknown[];
};

function plausibleFn(): Plausible | undefined {
  return (window as Window & { plausible?: Plausible }).plausible;
}

function installPlausibleQueue(): void {
  const w = window as Window & { plausible?: Plausible };
  if (typeof w.plausible === "function") return;
  const queued = function (this: unknown) {
    (queued.q = queued.q || []).push(arguments);
  } as Plausible;
  w.plausible = queued;
}

function track(eventName: string, props: Record<string, string>): void {
  installPlausibleQueue();
  try {
    plausibleFn()?.(eventName, { props });
  } catch {
    /* analytics must never break a call or a form */
  }
}

function elementFrom(target: EventTarget | null): Element | null {
  if (target instanceof Element) return target;
  if (target instanceof Node) return target.parentElement;
  return null;
}

function classNameOf(el: Element): string {
  return typeof el.className === "string" ? el.className : "";
}

function markersFrom(el: Element): string[] {
  const markers: string[] = [];
  const add = (name: string) => {
    if (!markers.includes(name)) markers.push(name);
  };
  if (el.closest(".cw-chat")) add("chat");
  if (el.closest(".callbar")) add("callbar");
  if (el.closest("header, .bar, .lp-bar")) add("header");
  if (el.closest(".mnav, .menu, #mnav, #menu")) add("menu");
  if (el.closest("footer, .foot")) add("footer");
  if (el.closest(".band, .cta-band")) add("band");
  if (el.closest(".hero, .lp-hero, .lp-card")) add("hero");
  if (el.closest(".info")) add("info");
  let node: Element | null = el;
  while (node) {
    if (node.closest(".emg") || emergencyClass(classNameOf(node))) add("emergency");
    node = node.parentElement;
  }
  return markers;
}

let fromAd = searchHasAdSource(location.search);
try {
  fromAd = rememberAdVisit(location.search, sessionStorage);
} catch {
  /* private browsing: the URL on this page still counts */
}

const pageApi = window as Window & {
  dpFromAd?: () => boolean;
  dpDroneOpening?: () => string;
};
pageApi.dpFromAd = () => fromAd;
pageApi.dpDroneOpening = () => droneFormOpening(fromAd);

function buttonFor(el: Element, kind: ControlKind): string {
  const link = el.closest("a");
  const text = (link || el).textContent || "";
  return controlId(location.pathname, kind, markersFrom(el), text);
}

function retagLink(link: HTMLAnchorElement): void {
  if (!isWhatsAppHref(link.href)) return;
  const button = buttonFor(link, "whatsapp");
  link.href = tagWhatsAppHref(link.href, location.pathname, button, fromAd);
}

let pendingForm = "";

document.addEventListener(
  "pointerdown",
  (event) => {
    const el = elementFrom(event.target);
    const link = el?.closest("a");
    if (link) retagLink(link);
  },
  true,
);

document.addEventListener(
  "click",
  (event) => {
    if (event.button !== 0) return;
    const el = elementFrom(event.target);
    const link = el?.closest("a");
    if (!link) return;
    const href = link.getAttribute("href") || link.href;
    if (isWhatsAppHref(link.href)) {
      retagLink(link);
      const button = buttonFor(link, "whatsapp");
      const payload = whatsappEvent(button, location.pathname);
      track(payload.name, payload.props);
      return;
    }
    if (isTelHref(href)) {
      const button = buttonFor(link, "tel");
      const payload = callEvent(button, location.pathname);
      track(payload.name, payload.props);
    }
  },
  true,
);

document.addEventListener(
  "auxclick",
  (event) => {
    if (event.button !== 1) return;
    const el = elementFrom(event.target);
    const link = el?.closest("a");
    if (!link || !isWhatsAppHref(link.href)) return;
    retagLink(link);
    const button = buttonFor(link, "whatsapp");
    const payload = whatsappEvent(button, location.pathname);
    track(payload.name, payload.props);
  },
  true,
);

document.addEventListener(
  "submit",
  (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    pendingForm = formControlId(location.pathname, form.id, markersFrom(form));
  },
  true,
);

document.addEventListener("submit", (event) => {
  const form = event.target;
  if (!(form instanceof HTMLFormElement)) return;
  const id = formControlId(location.pathname, form.id, markersFrom(form));
  pendingForm = "";
  if (!form.checkValidity()) return;
  const payload = formEvent(id, location.pathname);
  track(payload.name, payload.props);
});

const nativeOpen = window.open.bind(window);
window.open = (url?: string | URL, target?: string, features?: string): WindowProxy | null => {
  let next = url;
  if (typeof url === "string" && isWhatsAppHref(url)) {
    const button = pendingForm || "whatsapp";
    next = tagWhatsAppHref(url, location.pathname, button, fromAd);
  }
  pendingForm = "";
  return nativeOpen(next, target, features);
};
