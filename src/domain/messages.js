// Par défaut le domaine expose les identifiants. Le client peut traduire ses libellés.
let translate = key => key;
export let decimal = () => ',';
export function setTranslator(fn, separator) {
  translate = fn;
  decimal = separator;
}
export const tr = (...args) => translate(...args);
