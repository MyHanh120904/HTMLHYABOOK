import { registerRootComponent } from "expo";

import App from "./App";

// registerRootComponent gọi AppRegistry.registerComponent('main', () => App)
// và chuẩn bị môi trường cho cả Expo Go lẫn bản build APK.
registerRootComponent(App);
