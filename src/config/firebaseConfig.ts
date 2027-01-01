import { initializeApp, getApps, FirebaseApp } from 'firebase/app'
import { getFirestore, Firestore } from 'firebase/firestore'

import { devLog, devWarn } from '@/utils/security'

const firebaseConfig = {
  apiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID,
  measurementId: process.env.EXPO_PUBLIC_FIREBASE_MEASUREMENT_ID,
}

let app: FirebaseApp | undefined
let db: Firestore | undefined

try {
  if (getApps().length === 0) {
    if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
      devLog(
        '[Firebase] configuration is missing required fields. Some features may not work.'
      )
    } else {
      app = initializeApp(firebaseConfig)
      db = getFirestore(app)
    }
  } else {
    app = getApps()[0]
    db = getFirestore(app)
  }
} catch (error) {
  devWarn('[Firebase] initialization error:', error)
}

// Firestore 인스턴스를 안전하게 내보냅니다.
// 앱의 다른 파일에서 이 'db'를 import하여 사용하게 됩니다.
// db가 undefined일 수 있으므로 사용 시 null 체크가 필요합니다.
export { db }

// Firebase 초기화 상태 확인 함수
export function isFirebaseInitialized(): boolean {
  return db !== undefined && db !== null
}

// db가 없으면 에러를 던지는 헬퍼 함수
export function requireDb(): Firestore {
  if (!db) {
    throw new Error('Firestore가 초기화되지 않았습니다.')
  }
  return db
}
