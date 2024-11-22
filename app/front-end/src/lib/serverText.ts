import 'server-only';
import { cookies, headers } from 'next/headers';
import { languageCookie, pickLanguage, type Language } from '@/lib/languages';
import { translator, type Texts, type Translate } from '@/lib/translate';
import ar from '@/text/ar.json';
import en from '@/text/en.json';
import fr from '@/text/fr.json';

// Other languages have plural forms in more places than English. scripts/check-text.mjs compares the rest.
const texts = { en, fr, ar } as unknown as Record<Language, Texts>;

export function getLanguage() {
  const language = pickLanguage(cookies().get(languageCookie)?.value, headers().get('accept-language'));
  return { language, texts: texts[language] };
}

const translators: Partial<Record<Language, Translate>> = {};

/** The words for a server component, in the language of the visitor: const t = getText(). */
export function getText(): Translate {
  const { language } = getLanguage();
  return (translators[language] ??= translator(language, texts[language]));
}
