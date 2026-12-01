import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { business } from "./business.ts";
import {
  AD_STORAGE_KEY,
  callEvent,
  chatbotWhatsAppHref,
  controlId,
  droneButtonOpening,
  droneFormOpening,
  emergencyClass,
  formEvent,
  pagePath,
  pageSlug,
  rememberAdVisit,
  searchHasAdSource,
  tagMessage,
  tagWhatsAppHref,
  whatsappEvent,
  WHATSAPP_NUMBER,
  type KeyValueStore,
} from "./wa-track.ts";

const root = path.resolve(import.meta.dirname, "..");

function memory(start: Record<string, string> = {}): KeyValueStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(start));
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => {
      data.set(key, value);
    },
  };
}

function textOf(href: string): string {
  return new URL(href).searchParams.get("text") ?? "";
}

test("only Facebook utm sources count as an ad", () => {
  assert.equal(searchHasAdSource("?utm_source=facebook"), true);
  assert.equal(searchHasAdSource("?utm_source=fb"), true);
  assert.equal(searchHasAdSource("?utm_source=%20META%20"), true);
  assert.equal(searchHasAdSource("?utm_source=Instagram"), true);
  assert.equal(searchHasAdSource("?utm_source=IG"), true);
  assert.equal(searchHasAdSource("?utm_source=google"), false);
  assert.equal(searchHasAdSource("?utm_source=gbp"), false);
  assert.equal(searchHasAdSource("?utm_source=email"), false);
  assert.equal(searchHasAdSource("utm_source=google&utm_medium=cpc"), false);
  const facebook = memory();
  assert.equal(rememberAdVisit("?utm_source=facebook", facebook), true);
  assert.equal(facebook.getItem(AD_STORAGE_KEY), "1");
  const google = memory();
  assert.equal(rememberAdVisit("?utm_source=google", google), false);
  assert.equal(google.getItem(AD_STORAGE_KEY), null);
  assert.equal(rememberAdVisit("?utm_source=gbp", google), false);
  assert.equal(rememberAdVisit("?utm_source=email", google), false);
  assert.equal(google.getItem(AD_STORAGE_KEY), null);
});

test("fbclid marks the visit as an ad only when it is not blank", () => {
  assert.equal(searchHasAdSource("?fbclid=IwAR123"), true);
  assert.equal(searchHasAdSource("?utm_source=google&fbclid=IwAR123"), true);
  assert.equal(searchHasAdSource("?fbclid="), false);
  assert.equal(searchHasAdSource("?fbclid=%20%20"), false);
  const store = memory();
  assert.equal(rememberAdVisit("fbclid=abc", store), true);
  assert.equal(store.getItem(AD_STORAGE_KEY), "1");
  const blank = memory();
  assert.equal(rememberAdVisit("?fbclid=", blank), false);
  assert.equal(blank.getItem(AD_STORAGE_KEY), null);
});

test("a normal visit is not an ad", () => {
  assert.equal(searchHasAdSource(""), false);
  assert.equal(searchHasAdSource("?utm_medium=cpc"), false);
  assert.equal(searchHasAdSource("?utm_source="), false);
  assert.equal(searchHasAdSource("?utm_source=%20"), false);
  const store = memory();
  assert.equal(rememberAdVisit("", store), false);
  assert.equal(store.getItem(AD_STORAGE_KEY), null);
  assert.equal(rememberAdVisit("?gclid=abc", store), false);
  assert.equal(store.getItem(AD_STORAGE_KEY), null);
});

test("an ad landing is remembered on the next page in the session", () => {
  const store = memory();
  assert.equal(rememberAdVisit("?fbclid=IwAR1", store), true);
  assert.equal(rememberAdVisit("", store), true);
  assert.equal(rememberAdVisit("?utm_source=google", store), true);
  assert.equal(store.getItem(AD_STORAGE_KEY), "1");
});

test("a stored ad flag is kept when a later page has no campaign parameters", () => {
  const store = memory({ [AD_STORAGE_KEY]: "1" });
  assert.equal(rememberAdVisit("?", store), true);
  assert.equal(store.getItem(AD_STORAGE_KEY), "1");
});

test("page slugs and event paths", () => {
  assert.equal(pageSlug("/"), "home");
  assert.equal(pageSlug("/index.html"), "home");
  assert.equal(pageSlug("/contact-us/"), "contact-us");
  assert.equal(pageSlug("/free-drone-survey/"), "free-drone-survey");
  assert.equal(pageSlug("/roofers-bolton/"), "roofers-bolton");
  assert.equal(pagePath("/"), "/");
  assert.equal(pagePath("/free-drone-survey/"), "/free-drone-survey");
  assert.equal(pagePath("/contact-us/?utm_source=facebook"), "/contact-us");
});

test("button ids used for tags and events", () => {
  assert.equal(controlId("/", "whatsapp", ["menu"]), "header");
  assert.equal(controlId("/", "whatsapp", ["emergency"]), "emergency-banner");
  assert.equal(controlId("/roofers-bolton/", "whatsapp", ["chat"]), "chatbot");
  assert.equal(controlId("/", "form", [], "", "quoteForm"), "quote-form");
  assert.equal(controlId("/free-drone-survey/", "whatsapp", ["hero"]), "free-drone-button");
  assert.equal(controlId("/free-drone-survey/", "form", [], "", "quoteForm"), "free-drone-form");
  assert.equal(controlId("/contact-us/", "whatsapp", ["info"], "Send us a photo of the job"), "contact-photo");
  assert.equal(controlId("/", "whatsapp", ["hero"]), "hero");
  assert.equal(controlId("/", "whatsapp", ["callbar"]), "callbar");
  assert.equal(controlId("/", "whatsapp", ["footer"]), "footer");
  assert.equal(controlId("/gallery/", "whatsapp", ["band"]), "band");
  assert.equal(controlId("/", "tel", ["header"]), "header");
  assert.equal(controlId("/free-drone-survey/", "tel", ["hero"]), "free-drone-call");
  assert.equal(controlId("/", "form", ["chat"], "", ""), "chatbot");
  assert.equal(emergencyClass("emg"), true);
  assert.equal(emergencyClass("mnav__emg"), true);
  assert.equal(emergencyClass("bar__end"), false);
});

test("prefill tags keep the WhatsApp number and a trailing space where the visitor continues", () => {
  const quote = tagWhatsAppHref(
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi Dale, I found you online. I'm after a quote for: ")}`,
    "/",
    "hero",
    false,
  );
  assert.equal(new URL(quote).pathname, `/${WHATSAPP_NUMBER}`);
  assert.equal(textOf(quote), "(ref: home-hero) Hi Dale, I found you online. I'm after a quote for: ");

  const emergency = tagWhatsAppHref(
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent("Hi, emergency: ")}`,
    "/roofers-bolton/",
    "emergency-banner",
    false,
  );
  assert.equal(textOf(emergency), "(ref: roofers-bolton-emergency-banner) Hi, emergency: ");

  const photo = tagWhatsAppHref(`https://wa.me/${WHATSAPP_NUMBER}`, "/contact-us/", "contact-photo", false);
  assert.equal(textOf(photo), "(ref: contact-us-contact-photo) Hi Dale.");
  assert.equal(new URL(photo).pathname, `/${WHATSAPP_NUMBER}`);

  const quoteForm = tagMessage(
    ["Hi Dale, I'd like a free quote.", "Name: Jane", "Phone: 07700900123", "Job: Roof repair"].join("\n"),
    "/",
    "quote-form",
    false,
  );
  assert.equal(
    quoteForm,
    "(ref: home-quote-form) Hi Dale, I'd like a free quote.\nName: Jane\nPhone: 07700900123\nJob: Roof repair",
  );
});

test("a second pass replaces the ref tag instead of stacking it", () => {
  const once = tagWhatsAppHref(`https://wa.me/${WHATSAPP_NUMBER}`, "/", "footer", false);
  const twice = tagWhatsAppHref(once, "/contact-us/", "footer", false);
  assert.equal(textOf(twice), "(ref: contact-us-footer) Hi Dale.");
  assert.equal(textOf(twice).match(/\(ref:/g)?.length, 1);
});

test("free drone survey wording follows the ad visit", () => {
  assert.equal(droneFormOpening(false), "Hi Dale, I'd like a free drone roof survey.");
  assert.equal(droneFormOpening(true), "Hi Dale, I'd like a free drone roof survey (from your Facebook ad).");
  assert.equal(droneButtonOpening(false), "Hi Dale, I'd like a free drone roof survey. My postcode is: ");
  assert.equal(
    droneButtonOpening(true),
    "Hi Dale, I'd like a free drone roof survey (from your Facebook ad). My postcode is: ",
  );

  const neutralForm = tagMessage(
    "Hi Dale, I'd like a free drone roof survey.\nName: Ada\nPhone: 07700900123\nNoticed: Gutters",
    "/free-drone-survey/",
    "free-drone-form",
    false,
  );
  assert.equal(
    neutralForm,
    "(ref: drone-form) Hi Dale, I'd like a free drone roof survey.\nName: Ada\nPhone: 07700900123\nNoticed: Gutters",
  );

  const adForm = tagMessage(
    "Hi Dale, I'd like a free drone roof survey.\nName: Ada",
    "/free-drone-survey/",
    "free-drone-form",
    true,
  );
  assert.equal(
    adForm,
    "(ref: drone-form) Hi Dale, I'd like a free drone roof survey (from your Facebook ad).\nName: Ada",
  );

  const rememberedAd = tagMessage(
    "Hi Dale, I'd like a free drone roof survey (from your Facebook ad).\nName: Ada",
    "/free-drone-survey/",
    "free-drone-form",
    false,
  );
  assert.equal(
    rememberedAd,
    "(ref: drone-form) Hi Dale, I'd like a free drone roof survey.\nName: Ada",
  );

  const button = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(droneButtonOpening(false))}`;
  assert.equal(
    textOf(tagWhatsAppHref(button, "/free-drone-survey/", "free-drone-button", false)),
    "(ref: drone-button) Hi Dale, I'd like a free drone roof survey. My postcode is: ",
  );
  assert.equal(
    textOf(tagWhatsAppHref(button, "/free-drone-survey/", "free-drone-button", true)),
    "(ref: drone-button) Hi Dale, I'd like a free drone roof survey (from your Facebook ad). My postcode is: ",
  );
});

test("event payloads name the button or form and the page path", () => {
  assert.deepEqual(whatsappEvent("header", "/"), {
    name: "WhatsApp Click",
    props: { button: "header", page: "/" },
  });
  assert.deepEqual(whatsappEvent("emergency-banner", "/contact-us/"), {
    name: "WhatsApp Click",
    props: { button: "emergency-banner", page: "/contact-us" },
  });
  assert.deepEqual(whatsappEvent("chatbot", "/gallery/"), {
    name: "WhatsApp Click",
    props: { button: "chatbot", page: "/gallery" },
  });
  assert.deepEqual(callEvent("callbar", "/free-drone-survey/"), {
    name: "Call Click",
    props: { button: "callbar", page: "/free-drone-survey" },
  });
  assert.deepEqual(formEvent("quote-form", "/"), {
    name: "Form Submit",
    props: { form: "quote-form", page: "/" },
  });
  assert.deepEqual(formEvent("free-drone-form", "/free-drone-survey/"), {
    name: "Form Submit",
    props: { form: "free-drone-form", page: "/free-drone-survey" },
  });
  assert.deepEqual(formEvent("chatbot", "/roofers-leigh/"), {
    name: "Form Submit",
    props: { form: "chatbot", page: "/roofers-leigh" },
  });
});

test("chatbot WhatsApp link keeps the same number and stays in sync", () => {
  const href = chatbotWhatsAppHref();
  assert.equal(href.startsWith(`https://wa.me/${WHATSAPP_NUMBER}?text=`), true);
  assert.equal(textOf(href), "(ref: chatbot) Hi Dale, I found you online. I'm after a quote for: ");
  assert.equal(business.links.whatsapp, href);
  assert.equal(business.links.book, href);
  assert.equal(business.links.phone, "01942 802880");
  assert.equal(business.links.phoneHref, "tel:+441942802880");
  assert.equal(business.actions.find((action) => action.id === "whatsapp")?.href, href);
  const widget = readFileSync(path.join(root, "chat/widget.js"), "utf8");
  assert.equal(widget.includes(href), true);
  assert.equal(widget.includes("https://wa.me/447587415299\""), false);
  const bundled = readFileSync(path.join(root, "api/chat.js"), "utf8");
  assert.equal(bundled.includes(href), true);
});

test("the free drone page no longer claims a Facebook ad in the source", () => {
  const page = readFileSync(path.join(root, "free-drone-survey/index.html"), "utf8");
  assert.equal(page.includes("from your Facebook ad"), false);
  assert.equal(page.includes("Hi Dale, I'd like a free drone roof survey."), true);
  assert.equal(page.includes("dpDroneOpening"), true);
  assert.equal(page.includes("wa.me/447587415299"), true);
  assert.equal(page.includes("01942 802880"), true);
});

test("the build adds one tracker and leaves the Search Console file alone", () => {
  const build = readFileSync(path.join(root, "scripts/build.mjs"), "utf8");
  assert.equal(build.includes('src="/track.js"'), true);
  assert.equal(build.includes("google8befe8a7d9c26cd2.html"), true);
  const verification = readFileSync(path.join(root, "google8befe8a7d9c26cd2.html"), "utf8");
  assert.equal(verification.includes("track.js"), false);
});
