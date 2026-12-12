import { initNavigation } from './navigation.js';
import { initLanguageLinks } from './localization.js';
import { initProcess } from './process.js';

initNavigation();
initLanguageLinks();
initProcess();

if (document.querySelector('#project-form')) {
  import('./form.js').then(({ initForm }) => initForm());
}
