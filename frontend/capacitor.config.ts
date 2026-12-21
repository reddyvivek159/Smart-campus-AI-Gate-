import type { CapacitorConfig } from '@capacitor/cli';

// Set CAP_SERVER_URL when building for a deployed HTTPS site so the APK
// automatically reflects every future web deployment without rebuilding:
//   $env:CAP_SERVER_URL = "https://your-app.vercel.app"
//   npx cap sync android
const remoteUrl = (process.env.CAP_SERVER_URL || '').trim().replace(/\/+$/, '');
const isHttpsRemote = remoteUrl.startsWith('https://');

const config: CapacitorConfig = {
  appId: 'com.smartcampus.app',
  appName: 'SMARTCAMPUS AI',
  webDir: 'dist',
  backgroundColor: '#02020a',
  appendUserAgent: 'SmartCampusAI-Android/1.0',
  server: {
    ...(remoteUrl
      ? {
          url: remoteUrl,
          cleartext: !isHttpsRemote,
        }
      : {
          // Local bundled mode (until a live HTTPS frontend URL is deployed)
          androidScheme: 'http',
          cleartext: true,
        }),
    errorPath: 'offline.html',
  },
  android: {
    backgroundColor: '#02020a',
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 1500,
      backgroundColor: '#02020a',
      showSpinner: false,
    },
  },
};

export default config;
