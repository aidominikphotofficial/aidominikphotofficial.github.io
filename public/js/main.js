import { initNavigation } from './navigation.js';
import { initLanguageLinks } from './localization.js';

initNavigation();
initLanguageLinks();

if (document.querySelector('#project-form')) {
  import('./form.js').then(({ initForm }) => initForm());
}
