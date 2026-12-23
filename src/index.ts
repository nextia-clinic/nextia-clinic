import { DEFAULT_LANG, isLang, messages, type Lang } from "./locales";

// Bindings available to the Worker. DB is the dev D1 database (see
// wrangler.jsonc). Nothing on this placeholder page reads it yet; it is wired
// so later modules (booking, payments, records) can use it.
export interface Env {
  DB: D1Database;
}

// Choose the language the way a patient's choice should travel with the
// request (CLAUDE.md §4): an explicit ?lang= wins, otherwise the browser's
// Accept-Language header, otherwise the default.
export function pickLang(request: Request): Lang {
  const url = new URL(request.url);
  const queryLang = url.searchParams.get("lang");
  if (isLang(queryLang)) return queryLang;

  const header = request.headers.get("Accept-Language") ?? "";
  // Take the first language tag's base subtag, e.g. "fr-CA,en;q=0.8" -> "fr".
  const first = header.split(",")[0]?.trim().split("-")[0]?.toLowerCase();
  if (isLang(first)) return first;

  return DEFAULT_LANG;
}

export function renderPage(lang: Lang): string {
  const t = messages[lang];
  const other = messages[lang].otherLang;
  return `<!doctype html>
<html lang="${t.htmlLang}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${t.title}</title>
  </head>
  <body>
    <main>
      <h1>${t.heading}</h1>
      <p>${t.body}</p>
      <p><a href="/?lang=${other}" lang="${messages[other].htmlLang}">${t.otherLangLabel}</a></p>
    </main>
  </body>
</html>
`;
}

export default {
  async fetch(request: Request, _env: Env): Promise<Response> {
    const lang = pickLang(request);
    return new Response(renderPage(lang), {
      headers: {
        "content-type": "text/html; charset=utf-8",
        "content-language": lang,
      },
    });
  },
} satisfies ExportedHandler<Env>;
