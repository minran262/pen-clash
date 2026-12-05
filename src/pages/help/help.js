import HelpComponent from './help.vue';
import { BasePage } from '../../base-page.js';

class PageHelp extends BasePage {
  onLoad(options) {
    super.onLoad(options);
    this.setRootComponent(HelpComponent);
  }
}

export default PageHelp;
