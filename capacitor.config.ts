import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.funkshelf.app",
  appName: "FunkShelf",
  webDir: "dist",
  android: {
    allowMixedContent: false
  }
};

export default config;
