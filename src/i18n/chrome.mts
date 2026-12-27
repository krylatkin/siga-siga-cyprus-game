import { i18n, localization, translate } from './index.mts';

export function initPageLanguage(document: Document) {
  function paint() {
    document.documentElement.lang = i18n.language;
    document.title = translate('common:title');
    for (const element of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
      element.textContent = translate(element.dataset.i18n!);
    }
    for (const attribute of ['aria-label', 'title', 'alt']) {
      const key = 'data-i18n-' + attribute;
      for (const element of document.querySelectorAll('[' + key + ']')) {
        element.setAttribute(attribute, translate(element.getAttribute(key)!));
      }
    }
  }

  paint();
  i18n.on('languageChanged', paint);
  document.defaultView?.addEventListener('languagechange', localization.refreshLanguage);
}
