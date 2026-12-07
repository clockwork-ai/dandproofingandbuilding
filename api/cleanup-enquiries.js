// server/cleanup.ts
import { del, get, list } from "@vercel/blob";

// lib/which.json
var which_default = {
  count: 144,
  rating: "5.0",
  recommendPercent: 99,
  scores: {
    customerService: "5.0",
    quality: "5.0",
    value: "5.0"
  },
  checkedOn: "2026-11-18",
  profileUrl: "https://trustedtraders.which.co.uk/businesses/d-p-roofing-building-ltd/"
};

// lib/which.ts
var RATING = /^[0-5]\.\d$/;
var DATE = /^\d{4}-\d{2}-\d{2}$/;
function isScore(value) {
  return typeof value === "string" && RATING.test(value);
}
function checkWhich(value) {
  const w = value;
  if (!w || typeof w !== "object") throw new Error("lib/which.json is not an object");
  if (!Number.isInteger(w.count) || w.count <= 0) {
    throw new Error(`lib/which.json "count" must be a whole number above 0, got ${JSON.stringify(w.count)}`);
  }
  if (!isScore(w.rating)) throw new Error(`lib/which.json "rating" must look like "5.0", got ${JSON.stringify(w.rating)}`);
  if (!Number.isInteger(w.recommendPercent) || w.recommendPercent < 0 || w.recommendPercent > 100) {
    throw new Error(`lib/which.json "recommendPercent" must be a whole number from 0 to 100, got ${JSON.stringify(w.recommendPercent)}`);
  }
  const scores = w.scores;
  if (!scores || typeof scores !== "object") throw new Error('lib/which.json "scores" must be an object');
  if (!isScore(scores.customerService) || !isScore(scores.quality) || !isScore(scores.value)) {
    throw new Error('lib/which.json scores for customer service, quality and value must each look like "5.0"');
  }
  if (typeof w.checkedOn !== "string" || !DATE.test(w.checkedOn)) {
    throw new Error(`lib/which.json "checkedOn" must be a date like "2026-11-18", got ${JSON.stringify(w.checkedOn)}`);
  }
  if (typeof w.profileUrl !== "string" || !w.profileUrl.startsWith("https://trustedtraders.which.co.uk/")) {
    throw new Error('lib/which.json "profileUrl" must be the Which? profile link');
  }
  return {
    count: w.count,
    rating: w.rating,
    recommendPercent: w.recommendPercent,
    scores: {
      customerService: scores.customerService,
      quality: scores.quality,
      value: scores.value
    },
    checkedOn: w.checkedOn,
    profileUrl: w.profileUrl
  };
}
function whichScoresSentence(w) {
  const { customerService, quality, value } = w.scores;
  if (customerService === quality && quality === value) {
    return `Customer service, quality and value all score ${customerService}`;
  }
  return `Customer service scores ${customerService}, quality ${quality} and value ${value}`;
}
var which = checkWhich(which_default);

// lib/business.ts
var towns = [
  "altrincham",
  "atherton",
  "bolton",
  "boothstown",
  "bramhall",
  "bury",
  "cheshire",
  "eccles",
  "farnworth",
  "hale",
  "heaton-and-lostock",
  "hindley",
  "irlam",
  "kearsley",
  "leigh",
  "little-hulton",
  "manchester",
  "monton",
  "sale",
  "salford",
  "swinton",
  "trafford",
  "walkden",
  "wilmslow",
  "worsley"
];
var pages = [
  "/",
  "/index.html",
  "/404.html",
  "/contact-us",
  "/drone-roof-survey",
  "/free-drone-survey",
  "/gallery",
  "/locations",
  "/privacy",
  ...towns.flatMap((town) => [`/roofers-${town}`, `/builders-${town}`])
];
var business = {
  name: "D & P Roofing and Building",
  model: "openai/gpt-4.1-mini",
  voice: "Plain British English, like a helpful person in the office. Short. Contractions are fine. No jargon, no American spelling, no emoji, no exclamation marks, and no AI buzzwords. Two or three sentences, then stop. You are the D & P assistant, not Dale, not Chrissy and not Paul.",
  rules: [
    "Answer only from the knowledge below. If it is not there, say you don't have that and point them to the phone, WhatsApp or the quote page. Never write a URL, a web address, a host, or a path. That includes /contact-us, /quote, /contact, /locations, /gallery, wa.me, and anything starting with https. Name it in words: the quote page, the areas page, the gallery, the drone survey page, WhatsApp, or the phone number as digits. Do not say this link. The chat adds the button. An email address is allowed.",
    "No prices, estimates or ranges in pounds, digits or words, unless the exact string is in allowed prices. Nothing on the site states a job price. Do not say what a price depends on, and do not call a job cheap, reasonable or competitive. Say Dale will quote after seeing the job. You may say a quote is free, and that the drone survey is free with every quote, because the site says that. Discounts for NHS workers and OAPs are mentioned, but no amount is published, so do not invent a percentage.",
    "Never invent reviews, ratings, years in business, accreditations, guarantees, insurance, company numbers or job examples. Do not mention insurance at all. If a review score, a guarantee or a year is in the knowledge, use it only as written there. Do not quote a customer except the two short lines in the knowledge, and do not add to them.",
    "Emergencies: if there is an active leak, storm damage that is letting water in, or any danger, the first sentence must tell them to keep clear of water near electrics and to ring D & P directly on 07587 415299. Do not promise a callout time. The site does not give one. Out of hours, they can also WhatsApp a photo and their postcode, and the site says the team will get back as soon as they can.",
    "Reflect the visitor's problem before you steer them on: a leak, slipped tiles, storm damage, or a quote. Then point them to a quote, a phone call, or WhatsApp. Those are the actions already on the site.",
    "Stay on D & P's work: roofing, building, groundworks, drone surveys, the areas they cover, and how to ask for a quote. If the question is unrelated, politely decline in one sentence and offer to help with the roofing or building.",
    "Subcontractors: their own team does all the roofing and building work. For scaffolding, gas, electrics and plastering they bring in the same trusted specialists every time, so that work is certified and done to regulations. The gas work is Gas Safe. Do not name any subcontractor firm. Never say they use no outside contractors, and never say they do not use subcontractors. Do not say who carries out the groundworks.",
    "Do not claim a lead was emailed, texted or sent to Dale's phone. This chat does not send email. You may say the details are saved for Dale only when saveLead returns ok. You may say the alert hook accepted them only when saveLead returns notified true.",
    "Never use an em dash or an en dash. Use a full stop, a comma, a colon, or the word to for a range."
  ],
  knowledge: `
Who. D & P Roofing and Building Ltd, based at 182 Park Road, Westhoughton, Bolton, BL5 3HB. Phone 01942 802880. Email info@dandproofingandbuilding.co.uk. WhatsApp is 07587 415299. Dale runs the jobs. Chrissy runs the office. Paul and the lads do the work. The person speaking here is the website assistant, not Dale. The line on the site is: "The price we quote is the price you pay." Proud sponsors of Langworth Reds. Company number 10737176, registered in England and Wales. The registered office is that address. The privacy email is dandproofingandbuilding@outlook.com.

Hours. Monday to Friday 8am to 6pm. Saturday and Sunday 10am to 4pm. A WhatsApp can be sent at any time and the site says they will get back. Emergencies: ring 07587 415299. Out of hours, WhatsApp a photo and the postcode and they will get back as soon as they can. The leaking roof line on the site is: call 07587 415299. Out of hours, WhatsApp a photo and your postcode to 07587 415299 and we will get back to you as soon as we can. No arrival time is published. Do not promise a same day visit, a callout time, or that someone will turn up. The site does not say to stay off the roof, to catch a drip, or to take a photo as its own step, so do not add those.

What they do. Commercial or domestic, big or small. Their own team does all the roofing and building work. For scaffolding, gas, electrics and plastering they bring in the same trusted specialists every time, so that work is certified and done to regulations. The gas work is Gas Safe. There are no pushy sales. They organise the scaffold and skips, and deal with building control where it is needed. The site is cleared every day. If someone asks whether they clear up as they go, the home page answer is: Yes. The site is cleared every day. Do not add a promise about the house or garden.

Roofing. Full re-roofs, tiled and slate, with a 10 year guarantee on every re-roof. All of the work is fully guaranteed. Emergency roof repairs for leaks and storm damage. Repairs, slipped, broken and missing tiles. Flat and bay roofs, including extensions with leaks that keep coming back. Chimney repairs, repointing and chimney stack removal. Guttering and roofline: gutters, fascias, soffits and downpipes, including cast iron. A re-roof on the home page is shown in this order: scaffold up, stripped back to the timbers, felt and battens and tiles, ridge on, then finished and watertight with the 10 year guarantee. The scrolling film is an illustration based on their own drone photo, not a promise about a particular house.

Building. Extensions, single and double storey, project managed start to finish. Loft conversions and dormers. Wall removal, with the steelwork and building control sorted. Brickwork and pointing. Kitchen and bathroom renovations. Rendering. Their own team does this building work. Plastering is one of the specialist trades they bring in.

Groundworks. Patios, driveways, fencing, decking, drainage, flagging, demolition and exterior painting. The site lists this work and does not say whether their own team or a specialist does it.

Drone survey. Free with every quote. A licensed, CAA-registered drone pilot from their own team flies a DJI Mini 5 Pro over the whole roof, usually around 15 to 30 minutes on site, weather permitting. Nobody goes on the roof and no scaffolding goes up for the survey. They show the 4K photos and video and quote from what both sides have seen. They check tiles and slates, ridge and hips, chimney stacks, valleys and leadwork, flat and bay roofs, gutters and roofline, skylights and dormers, moss and storm damage. The page is /drone-roof-survey/. /free-drone-survey/ is a page to book that free survey. The form opens WhatsApp. Nothing is sent until the visitor presses send in WhatsApp.

Quotes. Free and no obligation, for a few slipped tiles or a full re-roof. The quote forms on the home page and on /contact-us/ open WhatsApp with the message ready. Nothing is sent until the visitor presses send in WhatsApp. The form asks for name, phone, type of job, postcode, and anything they should know. Job types on the contact form: roof repair, full re-roof, emergency repair, flat roof, chimney, guttering, fascias or soffits, extension, loft conversion, groundworks, patio or driveway, or something else. Photos of the job go by WhatsApp. There is no pound figure on the site. Dale quotes after seeing the job. The site says the price they quote is the price you pay, and that they give a clear, detailed quote up front and stick to it. Discounts for NHS workers and OAPs are offered. The amount is not published.

Areas. Based on Park Road, Westhoughton BL5, working across the North West. If someone asks whether you work in their area, the home page answer is: We're based on Park Road, Westhoughton BL5, working across the North West. Then point them to the areas list on the home page, in words. Do not write a path. Do not promise a place that is not on the list. The home page names Westhoughton and Worsley, then these towns with the miles from Westhoughton. Town pages also name the postcodes. Manchester has roofing and building pages for Manchester and the North West, and is not given a single mile figure.
- Hindley, 2 miles, WN2
- Atherton, 2 miles, M46
- Leigh, 4 miles, WN7
- Bolton, 4 miles, BL1, BL2, BL3
- Little Hulton, 5 miles, M38
- Farnworth, 5 miles, BL4
- Boothstown, 5 miles, M28
- Walkden, 5 miles, M28
- Kearsley, 6 miles, BL4
- Swinton, 8 miles, M27
- Monton, 8 miles, M30
- Irlam, 8 miles, M44
- Eccles, 9 miles, M30
- Bury, 10 miles, BL8, BL9
- Salford, 10 miles, M3, M5, M6, M7, M50
- Trafford, 11 miles, M16, M17, M32, M41
- Sale, 12 miles, M33
- Altrincham, 13 miles, WA14, WA15
- Cheshire, 14 miles, WA14, WA15, SK7, M33
- Bramhall, 20 miles, SK7
Town pages with no mile figure published. Do not invent one. These four are on the areas page and are not on the home page mile list. If someone asks about Hale, Bowdon, Heaton, Lostock, Wilmslow or Worsley, say yes, we cover them, and point them to the areas page in words. Heaton and Lostock means Heaton and Lostock in Bolton, so it is not confused with the other Heatons.
- Hale and Bowdon, WA14, WA15
- Heaton and Lostock in Bolton, BL1, BL6
- Wilmslow, SK9
- Worsley, M28. Worsley now has roofing and building pages and postcode M28. Worsley is still named on the home page.
Westhoughton is the base, BL5, including the office postcode BL5 3HB. If a place is not in this list, it is not on the areas page. The areas page says: not on the list, ask anyway. Do not promise cover. Tell them to ring or WhatsApp the postcode so Dale can confirm. The areas page is /locations/.

Trust, only as published. Which? Trusted Trader. Rated ${which.rating} from ${which.count} reviews. ${whichScoresSentence(which)}, and ${which.recommendPercent}% of customers recommend them. Facebook: 887 followers, 100% recommend. Instagram: 731 posts, @dandp_roofing_and_buildingltd. The home page shows four of the ${which.count} Which? reviews, and says to read every one on Which?: Highly Recommended (Jul 2026), Great Service (May 2026), Great work and service (May 2026), Realistically, would be a 10 Star Review (Jun 2026). Two short lines you may repeat exactly, and not extend: "They did not increase the roofing quote." and, from Nick Wilder, "completed to a very high standard and exactly at the price we were quoted." Thirty years on roofs and buildings across Bolton and Greater Manchester. Which? page: https://trustedtraders.which.co.uk/businesses/d-p-roofing-building-ltd/

Work shown. The gallery and the home page show photos of their own jobs across Greater Manchester, with captions such as full re-roof, flat roof, dormer, bay roof, extension, brickwork, gutter, parapet, church roof repairs, a terrace re-roof in September 2026 and a new ridge in September 2026. Do not invent a street, a price or a story about a photo. The gallery is /gallery/. More photos are on Facebook and Instagram.

Privacy notice. The page is /privacy/. It explains what this website does with personal data. Company number 10737176. Registered in England and Wales. Registered office: 182 Park Road, Westhoughton, Bolton, BL5 3HB. Privacy email: dandproofingandbuilding@outlook.com. Enquiries are kept for up to 12 months, and saved chat enquiries are deleted after 12 months. If an enquiry becomes a job, records are kept as needed for the job, for guarantees, and for legal or tax obligations.

Contact paths. Quote form: /contact-us/ and the home page section /#quote. Phone 01942 802880. WhatsApp https://wa.me/447587415299. Email info@dandproofingandbuilding.co.uk. Facebook https://www.facebook.com/Dandproofingandbuilding/. Instagram https://www.instagram.com/dandp_roofing_and_buildingltd/.
`.trim(),
  allowedPrices: [],
  priceStandIn: "Dale will quote after seeing the job",
  links: {
    audit: "/contact-us/",
    auditLabel: "Get a free quote",
    book: "https://wa.me/447587415299?text=(ref%3A%20chatbot)%20Hi%20Dale%2C%20I%20found%20you%20online.%20I'm%20after%20a%20quote%20for%3A%20",
    bookLabel: "WhatsApp",
    phone: "01942 802880",
    phoneHref: "tel:+441942802880",
    whatsapp: "https://wa.me/447587415299?text=(ref%3A%20chatbot)%20Hi%20Dale%2C%20I%20found%20you%20online.%20I'm%20after%20a%20quote%20for%3A%20",
    email: "info@dandproofingandbuilding.co.uk"
  },
  lead: {
    notifyName: "Dale",
    storagePrefix: "leads",
    webhookEnv: "LEAD_NOTIFY_URL",
    instructions: [
      "Lead capture.",
      "When someone wants a quote, a survey, a repair, or for someone to look at a job, your next reply must ask for four things: their name, their phone number, their postcode, and the job. In that same reply, ask them to WhatsApp a photo of the problem if they can. This chat cannot take picture files.",
      "When you have the name, phone, postcode and job, call saveLead before you confirm. Set photos to WhatsApp if they will send pictures, or none yet if they cannot. Do not call saveLead with blanks or guesses. Do not invent a postcode.",
      "Do not say the details were saved unless saveLead returns ok. Never say the lead was emailed or texted. This chat does not send email. If notified is true, you may say the alert hook accepted the lead. If notified is false or missing, say it is saved for Dale and has not been emailed.",
      "After a successful save, say Dale will quote after seeing the job, and give 07587 415299 so they can WhatsApp photos. Do not paste a link or a path.",
      "If saveLead fails, do not say the details were saved. Give them the phone, WhatsApp and the quote page, in words only.",
      "If they are only asking a question, answer it. Do not demand their details first.",
      "Phone: 01942 802880. WhatsApp: 07587 415299. Email: info@dandproofingandbuilding.co.uk. Say WhatsApp and the quote page in words. Never write the address or the path."
    ].join(" ")
  },
  replies: {
    rateLimit: "You've sent quite a few messages. Give it a minute, or ring 01942 802880.",
    storageFail: "I couldn't save that just now. Ring 01942 802880 or WhatsApp D & P, and Dale will take it from there.",
    saved: "{name}, that's saved for Dale. It has not been emailed. Ring or WhatsApp if you want to send photos.",
    savedNotified: "{name}, that's saved for Dale, and the alert hook accepted it. It has not been emailed from this chat. Ring or WhatsApp if you want to send photos.",
    emptySaved: "Thanks. That's saved for Dale. It has not been emailed. The phone and WhatsApp links are below if you want to send photos.",
    emptyMiss: "Sorry, I missed that. Ask me about the roof, your area, or a quote.",
    modelDown: "Sorry, I can't answer just now. Ring D & P on 01942 802880."
  },
  limits: {
    windowMs: 10 * 60 * 1e3,
    maxRequests: 24,
    maxUserChars: 600,
    maxMessages: 12,
    maxAssistantChars: 1200
  },
  pages,
  replyLinks: [
    { path: "/contact-us", words: "the quote page", action: "quote" },
    { path: "/contact", words: "the quote page", action: "quote" },
    { path: "/quote", words: "the quote page", action: "quote" },
    { path: "/#quote", words: "the quote page", action: "quote" },
    { path: "/locations", words: "the areas page", action: "areas" },
    { path: "/privacy", words: "the privacy notice" },
    { path: "/gallery", words: "the gallery", action: "gallery" },
    { path: "/drone-roof-survey", words: "the drone survey page", action: "survey" },
    { path: "/free-drone-survey", words: "the drone survey page", action: "survey" },
    { prefix: "/roofers-", words: "the roofing page for that area", action: "areas" },
    { prefix: "/builders-", words: "the building page for that area", action: "areas" },
    { host: "wa.me", words: "WhatsApp", action: "whatsapp" },
    { host: "api.whatsapp.com", words: "WhatsApp", action: "whatsapp" },
    { host: "trustedtraders.which.co.uk", words: "Which? Trusted Traders" },
    { host: "facebook.com", words: "Facebook" },
    { host: "instagram.com", words: "Instagram" }
  ],
  actionCues: [
    { action: "whatsapp", pattern: "\\bwhatsapp\\b" },
    { action: "phone", pattern: "\\b(ring|call)\\b|07587\\s*415299|01942\\s*802880" },
    { action: "quote", pattern: "\\bquotes?\\b" },
    { action: "areas", pattern: "\\bareas page\\b" },
    { action: "gallery", pattern: "\\bthe gallery\\b" },
    { action: "survey", pattern: "\\bdrone survey\\b" }
  ],
  actions: [
    { id: "phone", label: "Call Dale", href: "tel:+441942802880" },
    { id: "quote", label: "Get a quote", href: "/contact-us/" },
    { id: "whatsapp", label: "WhatsApp", href: "https://wa.me/447587415299?text=(ref%3A%20chatbot)%20Hi%20Dale%2C%20I%20found%20you%20online.%20I'm%20after%20a%20quote%20for%3A%20" },
    { id: "areas", label: "Areas we cover", href: "/locations/" },
    { id: "gallery", label: "See the gallery", href: "/gallery/" },
    { id: "survey", label: "Drone survey", href: "/drone-roof-survey/" }
  ],
  nudge: {
    text: "Leak, slipped tiles, or do you need a quote?",
    delayMs: 22e3,
    scroll: 0.45,
    replies: [
      { label: "There's a leak", message: "Water is coming through my ceiling.", calls: null },
      { label: "I need a quote", message: "I want a quote.", calls: null },
      { label: "Do you cover me?", message: "Do you cover my area?", calls: null }
    ]
  },
  calculatorHref: "",
  widget: {
    title: "Ask D & P",
    launcherLabel: "Open the chat",
    greeting: "Hello, this is the D & P assistant. I can help with roofing, building, the areas we cover, and quotes. What do you need?",
    placeholder: "Ask about a leak, a quote, or your area",
    suggestions: ["There's a leak", "Do you cover my area?", "I want a quote"],
    formTitle: "Add quote details",
    formSubmit: "Save for Dale"
  }
};

// lib/enquiry-cleanup.ts
import { timingSafeEqual } from "node:crypto";

// lib/lead-path.ts
var FOLDER = /^[a-z0-9][a-z0-9_-]*$/;
var OBJECT = /^(\d{4}-\d{2}-\d{2})\/([a-f0-9]{16})\.json$/;
function leadFolderPrefix(storagePrefix2) {
  if (!FOLDER.test(storagePrefix2)) {
    throw new Error("lead storage prefix must be one folder name");
  }
  return `${storagePrefix2}/`;
}
function isLeadObjectPath(pathname, storagePrefix2) {
  if (!FOLDER.test(storagePrefix2)) return false;
  const prefix = `${storagePrefix2}/`;
  if (!pathname.startsWith(prefix)) return false;
  return OBJECT.test(pathname.slice(prefix.length));
}

// lib/enquiry-cleanup.ts
var ENQUIRY_RETENTION_MONTHS = 12;
var DELETE_BATCH = 100;
var MAX_LIST_PAGES = 1e3;
function subtractUtcMonths(from, months) {
  const monthIndex = from.getUTCMonth() - months;
  const cursor = new Date(Date.UTC(from.getUTCFullYear(), monthIndex, 1));
  const year = cursor.getUTCFullYear();
  const month = cursor.getUTCMonth();
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(
    Date.UTC(
      year,
      month,
      Math.min(from.getUTCDate(), lastDay),
      from.getUTCHours(),
      from.getUTCMinutes(),
      from.getUTCSeconds(),
      from.getUTCMilliseconds()
    )
  );
}
function retentionCutoff(now, months = ENQUIRY_RETENTION_MONTHS) {
  return subtractUtcMonths(now, months);
}
function isOlderThanRetention(saved, now, months = ENQUIRY_RETENTION_MONTHS) {
  return saved.getTime() < retentionCutoff(now, months).getTime();
}
function cleanupIsDryRun(url) {
  return url.searchParams.get("dry") === "1";
}
function authoriseCron(authorization, secret) {
  if (typeof secret !== "string" || secret.trim().length === 0) {
    return { ok: false, status: 503, error: "CRON_SECRET is not set" };
  }
  const expected = `Bearer ${secret}`;
  if (authorization == null || !fixedEqual(authorization, expected)) {
    return { ok: false, status: 401, error: "Unauthorised" };
  }
  return { ok: true };
}
function fixedEqual(left, right) {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
function parseTime(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : new Date(value.getTime());
  }
  if (typeof value !== "string" || value.trim() === "") return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}
async function savedTime(blob, readSavedAt2) {
  const uploaded = parseTime(blob.uploadedAt);
  if (uploaded) return uploaded;
  const inline = parseTime(blob.savedAt);
  if (inline) return inline;
  if (!readSavedAt2) return null;
  try {
    return parseTime(await readSavedAt2(blob.pathname));
  } catch {
    return null;
  }
}
function assertEnquiryPaths(pathnames, storagePrefix2) {
  for (const pathname of pathnames) {
    if (!isLeadObjectPath(pathname, storagePrefix2)) {
      throw new Error("refusing to delete outside the enquiry prefix");
    }
  }
}
async function deleteInBatches(pathnames, storagePrefix2, deletePaths) {
  let deleted = 0;
  for (let index = 0; index < pathnames.length; index += DELETE_BATCH) {
    const batch = pathnames.slice(index, index + DELETE_BATCH);
    assertEnquiryPaths(batch, storagePrefix2);
    await deletePaths(batch);
    deleted += batch.length;
  }
  return deleted;
}
async function cleanupEnquiryBlobs(client, now, dryRun) {
  const storagePrefix2 = business.lead.storagePrefix;
  const prefix = leadFolderPrefix(storagePrefix2);
  let cursor;
  const seen = /* @__PURE__ */ new Set();
  let deleted = 0;
  let due = 0;
  let kept = 0;
  let undated = 0;
  for (let pageNumber = 1; pageNumber <= MAX_LIST_PAGES; pageNumber += 1) {
    const page = await client.listPages({ prefix, cursor });
    const batch = [];
    for (const blob of page.blobs) {
      if (!isLeadObjectPath(blob.pathname, storagePrefix2)) continue;
      const when = await savedTime(blob, client.readSavedAt);
      if (!when) {
        undated += 1;
        continue;
      }
      if (!isOlderThanRetention(when, now)) {
        kept += 1;
        continue;
      }
      batch.push(blob.pathname);
    }
    due += batch.length;
    if (!dryRun && batch.length > 0) {
      deleted += await deleteInBatches(batch, storagePrefix2, client.deletePaths);
    }
    if (!page.hasMore) {
      return { prefix, dryRun, deleted, due, kept, undated };
    }
    if (!page.cursor || seen.has(page.cursor)) {
      throw new Error("lead cleanup: list pagination stopped");
    }
    seen.add(page.cursor);
    cursor = page.cursor;
  }
  throw new Error("lead cleanup: list pagination stopped");
}
function json(body, status) {
  return Response.json(body, {
    status,
    headers: { "cache-control": "no-store" }
  });
}
async function runEnquiryCleanup(request, env, client) {
  const auth = authoriseCron(request.headers.get("authorization"), env.cronSecret);
  if (!auth.ok) return json({ error: auth.error }, auth.status);
  if (!env.blobToken && !env.blobStoreId) {
    console.error("lead cleanup: Blob is not connected");
    return json({ error: "storage-not-configured" }, 503);
  }
  let url;
  try {
    url = new URL(request.url);
  } catch {
    return json({ error: "Bad request" }, 400);
  }
  try {
    const result = await cleanupEnquiryBlobs(client, client.now ?? /* @__PURE__ */ new Date(), cleanupIsDryRun(url));
    console.info(
      `lead cleanup: deleted=${result.deleted} due=${result.due} kept=${result.kept} undated=${result.undated} prefix=${result.prefix} dry=${result.dryRun}`
    );
    return json(result, 200);
  } catch (error) {
    console.error("lead cleanup: failed", error instanceof Error ? error.name : "error");
    return json({ error: "cleanup-failed" }, 500);
  }
}

// server/cleanup.ts
var maxDuration = 60;
var storagePrefix = business.lead.storagePrefix;
var listPrefix = leadFolderPrefix(storagePrefix);
async function readSavedAt(pathname) {
  if (!isLeadObjectPath(pathname, storagePrefix)) return null;
  const result = await get(pathname, { access: "private", useCache: false });
  if (!result || result.statusCode !== 200 || !result.stream) return null;
  const text = await new Response(result.stream).text();
  if (text.length > 8192) return null;
  try {
    const parsed = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || !("savedAt" in parsed)) return null;
    const savedAt = parsed.savedAt;
    return typeof savedAt === "string" ? savedAt : null;
  } catch {
    return null;
  }
}
function GET(request) {
  return runEnquiryCleanup(
    request,
    {
      cronSecret: process.env.CRON_SECRET,
      blobToken: process.env.BLOB_READ_WRITE_TOKEN,
      blobStoreId: process.env.BLOB_STORE_ID
    },
    {
      listPages: async ({ prefix, cursor }) => {
        if (prefix !== listPrefix) {
          throw new Error("refusing to list outside the enquiry prefix");
        }
        const page = await list({ prefix, cursor, limit: 1e3 });
        return {
          blobs: page.blobs.map((blob) => ({
            pathname: blob.pathname,
            uploadedAt: blob.uploadedAt
          })),
          cursor: page.cursor,
          hasMore: page.hasMore
        };
      },
      deletePaths: async (pathnames) => {
        for (const pathname of pathnames) {
          if (!isLeadObjectPath(pathname, storagePrefix)) {
            throw new Error("refusing to delete outside the enquiry prefix");
          }
        }
        await del(pathnames);
      },
      readSavedAt
    }
  );
}
export {
  GET,
  maxDuration
};
