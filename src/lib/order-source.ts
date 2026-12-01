// Works out where a visitor came from (Google, ChatGPT, Instagram…) so it can be saved with their order.
// Client-side only: reads document.referrer / UTM tags and remembers the result in localStorage.

const STORAGE_KEY = "machq_order_source";
const MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000; // forget the source after 30 days

type Rule = { match: RegExp; name: string; type: "AI" | "Search" | "Social" };

// Order matters: AI tools hosted on search domains (gemini.google.com, copilot.microsoft.com) come first.
const RULES: Rule[] = [
  { match: /(^|\.)(chatgpt\.com|chat\.openai\.com|openai\.com)$/, name: "ChatGPT", type: "AI" },
  { match: /(^|\.)perplexity\.ai$/, name: "Perplexity", type: "AI" },
  { match: /(^|\.)claude\.ai$/, name: "Claude", type: "AI" },
  { match: /(^|\.)(gemini\.google\.com|bard\.google\.com)$/, name: "Gemini", type: "AI" },
  { match: /(^|\.)copilot\.microsoft\.com$/, name: "Copilot", type: "AI" },
  { match: /(^|\.)(deepseek\.com|chat\.deepseek\.com)$/, name: "DeepSeek", type: "AI" },
  { match: /(^|\.)(grok\.com|x\.ai)$/, name: "Grok", type: "AI" },
  { match: /(^|\.)meta\.ai$/, name: "Meta AI", type: "AI" },
  { match: /(^|\.)(you\.com|phind\.com|poe\.com|mistral\.ai|chat\.mistral\.ai)$/, name: "Other AI", type: "AI" },

  { match: /(^|\.)google\.[a-z.]+$/, name: "Google", type: "Search" },
  { match: /(^|\.)bing\.com$/, name: "Bing", type: "Search" },
  { match: /(^|\.)duckduckgo\.com$/, name: "DuckDuckGo", type: "Search" },
  { match: /(^|\.)yahoo\.[a-z.]+$/, name: "Yahoo", type: "Search" },
  { match: /(^|\.)(yandex\.[a-z.]+|ya\.ru)$/, name: "Yandex", type: "Search" },
  { match: /(^|\.)baidu\.com$/, name: "Baidu", type: "Search" },
  { match: /(^|\.)ecosia\.org$/, name: "Ecosia", type: "Search" },
  { match: /(^|\.)search\.brave\.com$/, name: "Brave Search", type: "Search" },

  { match: /(^|\.)(facebook\.com|fb\.com|fb\.me|messenger\.com)$/, name: "Facebook", type: "Social" },
  { match: /(^|\.)instagram\.com$/, name: "Instagram", type: "Social" },
  { match: /(^|\.)(t\.co|twitter\.com|x\.com)$/, name: "X / Twitter", type: "Social" },
  { match: /(^|\.)reddit\.com$/, name: "Reddit", type: "Social" },
  { match: /(^|\.)tiktok\.com$/, name: "TikTok", type: "Social" },
  { match: /(^|\.)(youtube\.com|youtu\.be)$/, name: "YouTube", type: "Social" },
  { match: /(^|\.)(linkedin\.com|lnkd\.in)$/, name: "LinkedIn", type: "Social" },
  { match: /(^|\.)pinterest\.[a-z.]+$/, name: "Pinterest", type: "Social" },
  { match: /(^|\.)(t\.me|telegram\.org|telegram\.me)$/, name: "Telegram", type: "Social" },
  { match: /(^|\.)(whatsapp\.com|wa\.me)$/, name: "WhatsApp", type: "Social" },
  { match: /(^|\.)discord\.(com|gg)$/, name: "Discord", type: "Social" },
];

function classifyHost(host: string): string | null {
  const h = host.toLowerCase().replace(/^www\./, "");
  const rule = RULES.find((r) => r.match.test(h));
  return rule ? `${rule.type} – ${rule.name}` : null;
}

/** Turns the current visit into a label such as "Search – Google", "AI – ChatGPT", or null for a direct/internal visit. */
function detectSource(): string | null {
  const params = new URLSearchParams(window.location.search);

  // Google Ads / Microsoft Ads click ids
  if (params.get("gclid") || params.get("gbraid") || params.get("wbraid")) return "Ads – Google Ads";
  if (params.get("msclkid")) return "Ads – Microsoft Ads";
  if (params.get("fbclid")) return "Social – Facebook";

  // UTM tags (ChatGPT adds utm_source=chatgpt.com to links it shows)
  const utm = params.get("utm_source")?.trim();
  if (utm) {
    const known = classifyHost(utm.includes(".") ? utm : `${utm}.com`);
    const medium = params.get("utm_medium")?.trim();
    const campaign = params.get("utm_campaign")?.trim();
    const base = known ?? `Campaign – ${utm}`;
    const extra = [medium, campaign].filter(Boolean).join(" / ");
    return extra ? `${base} (${extra})` : base;
  }

  if (!document.referrer) return null;
  let host: string;
  try {
    host = new URL(document.referrer).hostname;
  } catch {
    return null;
  }
  if (host === window.location.hostname) return null; // moving between our own pages

  return classifyHost(host) ?? `Website – ${host.replace(/^www\./, "")}`;
}

/** Call on every page load. Keeps the most recent non-direct source; a direct visit never overwrites one. */
export function captureOrderSource() {
  try {
    const detected = detectSource();
    if (detected) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ source: detected, at: Date.now() }));
    }
  } catch {
    // storage blocked (private mode etc.) — the order will just say "Direct / unknown"
  }
}

/** The label to save with an order. */
export function getOrderSource(): string {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const { source, at } = JSON.parse(raw) as { source: string; at: number };
      if (source && Date.now() - at < MAX_AGE_MS) return source;
    }
  } catch {
    // fall through
  }
  return "Direct / unknown";
}
