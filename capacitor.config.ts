import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.saa.ghostgram',
  appName: 'GhostGram',
  webDir: 'www',
  server: {
    url: 'https://ghostgram.onrender.com',
    cleartext: false
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
