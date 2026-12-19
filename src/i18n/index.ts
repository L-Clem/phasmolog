import { setTranslator } from '../domain/messages.ts';
import i18next from 'i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import { writable, readonly } from 'svelte/store';

const loaders = {
  fr: () => import('./locales/fr.json', { with: { type: 'json' } }),
  en: () => import('./locales/en.json', { with: { type: 'json' } }),
};
const detector = new LanguageDetector();
const engine = i18next.createInstance();
const current = writable('fr');
export const language = readonly(current);
export const tr = (key: string, options?: Record<string, unknown>) => engine.t(key, options);
const translation = writable(tr);
export const translate = readonly(translation);
export const ghostName = (id) => tr('ghost.' + id);
export const locale = () => (engine.language === 'en' ? 'en-US' : 'fr-FR');
export const decimal = () => (engine.language === 'en' ? '.' : ',');
setTranslator(tr, decimal);

function publish(code) {
  document.documentElement.lang = code;
  document.title = 'Phasmophobia · ' + tr('Header.carnet_d_enquete');
  current.set(code);
  translation.set((key, options) => engine.getFixedT(code)(key, options));
}

export async function initialize() {
  detector.init(engine.services, {
    order: ['localStorage', 'navigator'],
    lookupLocalStorage: 'phasmo.language',
    caches: ['localStorage'],
  });
  const preferences = [
    detector.detect(['localStorage']),
    ...navigator.languages,
    detector.detect(['navigator']),
  ].flat().filter(Boolean);
  let code =
    preferences.map((tag) => tag.toLowerCase().split(/[-_]/)[0]).find((id) => Object.hasOwn(loaders, id)) ||
    'fr';
  let messages;
  try {
    messages = await loaders[code]();
  } catch (error) {
    if (code === 'fr') throw error;
    code = 'fr';
    messages = await loaders.fr();
  }
  await engine.init({
    lng: code,
    fallbackLng: false,
    keySeparator: false,
    nsSeparator: false,
    resources: { [code]: { translation: messages.default } },
    interpolation: { escapeValue: false },
  });
  publish(code);
}

export async function changeLanguage(code) {
  if (!Object.hasOwn(loaders, code)) return;
  if (!engine.hasResourceBundle(code, 'translation')) {
    const messages = await loaders[code]();
    engine.addResourceBundle(code, 'translation', messages.default);
  }
  await engine.changeLanguage(code);
  detector.cacheUserLanguage(code);
  publish(code);
}
