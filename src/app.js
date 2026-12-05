import { BasePage } from './base-page.js';

function viewportWidth() {
  try {
    if (typeof WXEnvironment !== 'undefined' && WXEnvironment && WXEnvironment.deviceWidth > 0) {
      return Number(WXEnvironment.deviceWidth);
    }
  } catch (e) {}
  return 960;
}

class App extends $falcon.App {
  onLaunch() {
    super.onLaunch();
    this.setViewPort(viewportWidth());
    $falcon.useDefaultBasePageClass(BasePage);
    console.warn('PC launch');
  }
}

export default App;
