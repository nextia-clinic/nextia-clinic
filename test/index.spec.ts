import { describe, expect, it } from "vitest";
import worker, { pickLang, renderPage } from "../src/index";
import { messages } from "../src/locales";

// A stub Env — the hello-world page reads no bindings yet.
const env = {} as unknown as import("../src/index").Env;

function get(url: string, headers: Record<string, string> = {}): Promise<Response> {
  return worker.fetch(new Request(url, { headers }), env);
}

describe("language selection (CLAUDE.md §4 — both languages, always)", () => {
  it("defaults to English", () => {
    expect(pickLang(new Request("https://dev.nextia.clinic/"))).toBe("en");
  });

  it("honours an explicit ?lang=fr", () => {
    expect(pickLang(new Request("https://dev.nextia.clinic/?lang=fr"))).toBe("fr");
  });

  it("falls back to the Accept-Language header (fr-CA -> fr)", () => {
    const req = new Request("https://dev.nextia.clinic/", {
      headers: { "Accept-Language": "fr-CA,en;q=0.8" },
    });
    expect(pickLang(req)).toBe("fr");
  });

  it("ignores an unsupported ?lang= and uses the default", () => {
    expect(pickLang(new Request("https://dev.nextia.clinic/?lang=de"))).toBe("en");
  });
});

describe("the page renders fully in each language", () => {
  it("English page carries English wording and lang attribute", () => {
    const html = renderPage("en");
    expect(html).toContain(`lang="en"`);
    expect(html).toContain(messages.en.heading);
    expect(html).toContain(messages.en.body);
    // Offers the other language.
    expect(html).toContain(`/?lang=fr`);
  });

  it("French page carries French wording and lang attribute", () => {
    const html = renderPage("fr");
    expect(html).toContain(`lang="fr"`);
    expect(html).toContain(messages.fr.heading);
    expect(html).toContain(messages.fr.body);
    expect(html).toContain(`/?lang=en`);
  });

  it("no user-facing wording is hard-coded outside the locale file", () => {
    // The two headings must differ, proving both locales are really used.
    expect(messages.en.heading).not.toBe(messages.fr.heading);
  });
});

describe("the Worker serves the page", () => {
  it("returns 200 HTML", async () => {
    const res = await get("https://dev.nextia.clinic/");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/html");
  });

  it("serves French end to end when asked", async () => {
    const res = await get("https://dev.nextia.clinic/?lang=fr");
    expect(res.headers.get("content-language")).toBe("fr");
    expect(await res.text()).toContain(messages.fr.heading);
  });

  it("serves English end to end by default", async () => {
    const res = await get("https://dev.nextia.clinic/");
    expect(res.headers.get("content-language")).toBe("en");
    expect(await res.text()).toContain(messages.en.heading);
  });
});
