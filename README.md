# 🌳 동리미 앱 (donglimi-app)

<img width="862" height="277" alt="동리미 배너" src="https://github.com/user-attachments/assets/a7b02a8e-69cc-4236-88fa-37ff010f0987" />

> 동의대학교 공지사항을 더 쉽고 빠르게 확인하고,
> 필요한 학과·키워드 소식만 골라 받을 수 있는 공지사항 알림 앱입니다.

[![App Store Download](https://img.shields.io/badge/App_Store-0D96F6?style=flat-square&logo=appstore&logoColor=white)](https://apps.apple.com/kr/app/동리미/id6754769898)
![Version](https://img.shields.io/badge/Version-2.0.0-1B64DA?style=flat-square)
![Expo SDK](https://img.shields.io/badge/Expo_SDK-58-000020?style=flat-square&logo=expo&logoColor=white)

이 프로젝트는 [Expo (React Native)](https://expo.dev/)를 기반으로 구축되었으며, [Firebase Firestore](https://firebase.google.com/)와 [Algolia](https://www.algolia.com/)를 백엔드로 활용합니다.

---

## 📍 주요 기능 (v2.0.0)

- **공지사항 피드**:
  - Firestore 실시간 공지 목록, 구독 게시판 빠른 필터 칩 바, 많이 스크랩된 **인기 공지 TOP 5** 캐러셀 제공
  - **읽은 공지 표시**, 카드 **원탭 북마크** 및 좌측 스와이프 스크랩 지원
- **강력한 전문 검색 (Algolia)**:
  - 2글자 이상 실시간 디바운스 검색, 최근 검색어 관리, 자주 찾는 추천 키워드 칩 제공
- **맞춤 푸시 알림 & 알림함**:
  - 내 학과·관심 키워드(장학, 취창업, 국제, 학사 등) 맞춤 푸시 구독
  - 탭 안읽음 배지, 전체/안 읽음 세그먼트, 1탭 즉시 읽음 처리 및 공지 열기, 포그라운드 알림 지원
- **캠퍼스 · 학사일정 & 로컬 리마인더**:
  - 앱 내 다가오는 일정 / 월별 학사일정 필터 및 **D-day 로컬 알림 리마인더** 원탭 등록·취소
  - 교내 주요 서비스(포털, 도서관, 식단 등) 빠른 바로가기 제공
- **스크랩 관리**:
  - 스크랩 내 키워드 검색, 게시판 필터, 최신/오래된순 정렬 및 오프라인 동기화 큐 지원
- **보안 강화 인앱 브라우저**:
  - 원문 열람 중 원탭 스크랩, 공지 다시 알림 리마인더, 링크 공유/복사 지원
  - OWASP MASVS 기반 URL 스킴·도메인 검증 및 안전한 WebView 격리 적용
- **디자인 시스템 & 다크모드**:
  - 2-Layer 시맨틱 토큰(`useTheme`), `Pretendard` 5종 폰트 내장 번들, `tabular-nums` 숫자 정렬
  - 설정 화면에서 **시스템 / 라이트 / 다크** 테마 즉시 전환

---

## 🛠️ 기술 스택 (Tech Stack)

### Core
![React Native](https://img.shields.io/badge/React_Native_0.88-61DAFB?style=flat-square&logo=react&logoColor=black)
![Expo](https://img.shields.io/badge/Expo_SDK_58-000020?style=flat-square&logo=expo&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript_6-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Expo Router](https://img.shields.io/badge/Expo_Router-000020?style=flat-square&logo=expo&logoColor=white)

### Backend, Search & Monetization
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Firestore](https://img.shields.io/badge/Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Algolia](https://img.shields.io/badge/Algolia-5468FF?style=flat-square&logo=algolia&logoColor=white)
![Google AdMob](https://img.shields.io/badge/Google_AdMob-EA4335?style=flat-square&logo=googleadmob&logoColor=white)

### State Management
![TanStack Query](https://img.shields.io/badge/TanStack_Query-FF4154?style=flat-square&logo=reactquery&logoColor=white)
![Zustand](https://img.shields.io/badge/Zustand-1A1A1A?style=flat-square)
![AsyncStorage](https://img.shields.io/badge/AsyncStorage-61DAFB?style=flat-square&logo=react&logoColor=black)

### UI & Styling
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![NativeWind](https://img.shields.io/badge/NativeWind_v4-38BDF8?style=flat-square&logo=tailwindcss&logoColor=white)
![Reanimated](https://img.shields.io/badge/Reanimated_v4-4630EB?style=flat-square&logo=reactnative&logoColor=white)
![Gesture Handler](https://img.shields.io/badge/Gesture_Handler-4630EB?style=flat-square&logo=reactnative&logoColor=white)
![Gorhom Bottom Sheet](https://img.shields.io/badge/Gorhom_BottomSheet-4630EB?style=flat-square)

---

## 🚀 로컬 개발 시작하기

```bash
# 1. 의존성 설치
pnpm install

# 2. 환경변수 설정 (.env.example 참고)
cp .env.example .env

# 3. Android 네이티브 빌드 시 프로젝트 루트에 google-services.json 배치
#    (EAS 빌드에서는 GOOGLE_SERVICES_JSON 시크릿으로 자동 주입됩니다)

# 4. 개발 서버 실행
pnpm start
```

### 검증 스크립트

```bash
pnpm typecheck          # TypeScript 타입 검사
pnpm lint               # ESLint 검사 및 자동 수정
npx expo install --check # Expo SDK 의존성 호환성 확인
```

---

## 📝 v2.0.0 주요 변경점

- **Expo SDK 58 업그레이드**: RN 0.88, React 19.3, Hermes/New Architecture 및 Reanimated v4 정합성 확보
- **디자인 전면 리디자인**: 2-Layer 시맨틱 토큰, 라이트/다크 모드, `Pretendard` 번들 적용
- **신규 기능**: 인기 스크랩 TOP 5, 읽은 공지 표시, 월별 학사일정 + D-day 로컬 리마인더, 인앱 브라우저 공지 리마인더, 스크랩 내 검색
- **수익화 & UX 개선**: 앱 오픈 광고(45분 쿨다운), 원문 복귀 75초 쿨다운 전면 광고, 홈 피드 인라인 MREC 카드
- **OWASP 보안 & 성능 최적화**: WebView 스킴/도메인 격리, 프로덕션 로그 제거, 전역 Provider 단일화(`Network`/`Ad`/`InAppBrowser`), Firestore·Algolia 읽기/전송 비용 절감
