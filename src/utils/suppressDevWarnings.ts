import { LogBox } from 'react-native'

if (__DEV__) {
  // nativewind(react-native-css-interop)가 모듈 로드 시점에 RN 0.88 deprecated ImageBackground를
  // 참조하면서 발생하는 개발용 경고 배너를 정리합니다.
  LogBox.ignoreLogs(['ImageBackground is deprecated'])
  const logBoxWithClear = LogBox as typeof LogBox & {
    clearAllLogs?: () => void
  }
  logBoxWithClear.clearAllLogs?.()
}
