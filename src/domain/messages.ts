// Par défaut le domaine expose les identifiants. Le client peut traduire ses libellés.
export type Translator = (key: string, options?: Record<string, unknown>) => string;
let translate: Translator = key => key;
export let decimal = () => ',';
export function setTranslator(fn: Translator, separator = () => ',') {
  translate = fn;
  decimal = separator;
}
export const tr: Translator = (...args) => translate(...args);
