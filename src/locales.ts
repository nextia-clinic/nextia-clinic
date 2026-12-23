// All user-facing wording lives here, never hard-coded in the code, so a new
// language can be added later (CLAUDE.md §4). Every page must work fully in
// English and French.

export type Lang = "en" | "fr";

export const SUPPORTED_LANGS: readonly Lang[] = ["en", "fr"];
export const DEFAULT_LANG: Lang = "en";

type Strings = {
  htmlLang: string;
  title: string;
  heading: string;
  body: string;
  otherLangLabel: string;
  otherLang: Lang;
};

export const messages: Record<Lang, Strings> = {
  en: {
    htmlLang: "en",
    title: "Nextia Clinic",
    heading: "Hello from Nextia Clinic",
    body: "The dev environment is live. There is nothing to book here yet.",
    otherLangLabel: "Français",
    otherLang: "fr",
  },
  fr: {
    htmlLang: "fr",
    title: "Clinique Nextia",
    heading: "Bonjour de la Clinique Nextia",
    body: "L'environnement de développement est en ligne. Il n'y a encore rien à réserver ici.",
    otherLangLabel: "English",
    otherLang: "en",
  },
};

export function isLang(value: string | null | undefined): value is Lang {
  return value === "en" || value === "fr";
}
