import type { ExpoConfig } from 'expo/config'

interface NodeFsLike {
  existsSync(filePath: string): boolean
  writeFileSync(filePath: string, data: string, encoding: string): void
}

interface NodePathLike {
  resolve(...segments: string[]): string
}

interface NodeBufferLike {
  from(input: string, encoding: string): { toString(enc: string): string }
}

declare const require: ((id: string) => unknown) | undefined

function resolveGoogleServicesFile(): string | undefined {
  const g = globalThis as unknown as {
    Buffer?: NodeBufferLike
    process?: { cwd?: () => string; env?: Record<string, string | undefined> }
  }
  const nodeRequire = typeof require === 'function' ? require : undefined
  const raw = g.process?.env?.GOOGLE_SERVICES_JSON?.trim()

  if (!nodeRequire) {
    return raw && raw.startsWith('/') ? raw : './google-services.json'
  }

  const fs = nodeRequire('node:fs') as NodeFsLike
  const path = nodeRequire('node:path') as NodePathLike
  const localPath = path.resolve(
    g.process?.cwd?.() ?? '.',
    'google-services.json'
  )

  if (raw) {
    // 1. EAS File env var (temp path may not end with .json) or explicit file path
    if (fs.existsSync(raw)) {
      return raw
    }

    // 2. Inline JSON or base64-encoded JSON stored as EAS Secret env var
    const decoded = raw.startsWith('{')
      ? raw
      : (g.Buffer?.from(raw, 'base64').toString('utf8').trim() ?? '')

    if (decoded.startsWith('{')) {
      fs.writeFileSync(localPath, decoded, 'utf8')
      return './google-services.json'
    }
  }

  return fs.existsSync(localPath) ? './google-services.json' : undefined
}

const resolvedGoogleServicesFile = resolveGoogleServicesFile()

const config: ExpoConfig = {
  name: '동리미',
  slug: 'donglimi-app',
  version: '2.0.0',
  orientation: 'default',
  icon: './src/assets/images/icon.png',
  scheme: 'donglimiapp',
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.seungjin051.donglimiapp',
    buildNumber: '50',
    infoPlist: {
      ITSAppUsesNonExemptEncryption: false,
      NSAppTransportSecurity: {
        NSExceptionDomains: {
          'lib.deu.ac.kr': {
            NSExceptionAllowsInsecureHTTPLoads: true,
            NSIncludesSubdomains: true,
          },
        },
      },
    },
  },
  android: {
    versionCode: 50,
    ...(resolvedGoogleServicesFile
      ? { googleServicesFile: resolvedGoogleServicesFile }
      : {}),
    adaptiveIcon: {
      foregroundImage: './src/assets/images/adaptive-icon.png',
      backgroundColor: '#FFFFFF',
    },
    predictiveBackGestureEnabled: false,
    package: 'com.seungjin051.donglimiapp',
  },
  web: {
    bundler: 'metro',
    output: 'static',
    favicon: './src/assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-web-browser',
    [
      'expo-splash-screen',
      {
        image: './src/assets/images/splash.png',
        imageWidth: 160,
        resizeMode: 'contain',
        backgroundColor: '#FFFFFF',
        dark: {
          image: './src/assets/images/splash.png',
          backgroundColor: '#0D0E0F',
        },
      },
    ],
    [
      'expo-font',
      {
        fonts: [
          './src/assets/fonts/Pretendard-Regular.otf',
          './src/assets/fonts/Pretendard-Medium.otf',
          './src/assets/fonts/Pretendard-SemiBold.otf',
          './src/assets/fonts/Pretendard-Bold.otf',
          './src/assets/fonts/Pretendard-ExtraBold.otf',
        ],
      },
    ],
    [
      'expo-notifications',
      {
        icon: './src/assets/images/notification-icon.png',
        color: '#1B64DA',
      },
    ],
    [
      'react-native-google-mobile-ads',
      {
        iosAppId: 'ca-app-pub-6797307832453076~2539092522',
        androidAppId: 'ca-app-pub-6797307832453076~5357795152',
      },
    ],
    [
      'expo-build-properties',
      {
        ios: {
          useFrameworks: 'static',
        },
      },
    ],
    './plugins/withGradleMemory.cjs',
  ],
  updates: {
    url: 'https://u.expo.dev/e0b0a38e-f8a6-44b6-a6be-270eaaff6f7a',
  },
  runtimeVersion: {
    policy: 'appVersion',
  },
  experiments: {
    typedRoutes: true,
  },
  extra: {
    LATEST_STORE_VERSION: '2.0.0',
    EXPO_PUBLIC_IOS_BANNER_AD_UNIT: process.env.EXPO_PUBLIC_IOS_BANNER_AD_UNIT,
    EXPO_PUBLIC_IOS_INTERSTITIAL_AD_UNIT:
      process.env.EXPO_PUBLIC_IOS_INTERSTITIAL_AD_UNIT,
    EXPO_PUBLIC_IOS_APP_OPEN_AD_UNIT:
      process.env.EXPO_PUBLIC_IOS_APP_OPEN_AD_UNIT,
    EXPO_PUBLIC_ANDROID_BANNER_AD_UNIT:
      process.env.EXPO_PUBLIC_ANDROID_BANNER_AD_UNIT,
    EXPO_PUBLIC_ANDROID_INTERSTITIAL_AD_UNIT:
      process.env.EXPO_PUBLIC_ANDROID_INTERSTITIAL_AD_UNIT,
    EXPO_PUBLIC_ANDROID_APP_OPEN_AD_UNIT:
      process.env.EXPO_PUBLIC_ANDROID_APP_OPEN_AD_UNIT,
    EXPO_PUBLIC_ALGOLIA_APPLICATION_ID:
      process.env.EXPO_PUBLIC_ALGOLIA_APPLICATION_ID,
    EXPO_PUBLIC_ALGOLIA_SEARCH_ONLY_API_KEY:
      process.env.EXPO_PUBLIC_ALGOLIA_SEARCH_ONLY_API_KEY,
    router: {},
    eas: {
      projectId: 'e0b0a38e-f8a6-44b6-a6be-270eaaff6f7a',
    },
  },
  owner: 'seungjin051',
}

export default config
