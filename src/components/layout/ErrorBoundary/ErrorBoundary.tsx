import React, { Component, ErrorInfo, ReactNode } from 'react'

import { Ionicons } from '@expo/vector-icons'
import { Text, TouchableOpacity, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

import { devWarn } from '@/utils/security'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  }

  public static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    devWarn('[ErrorBoundary] Uncaught error:', error.message, errorInfo)
  }

  private handleReset = () => {
    this.setState({ hasError: false })
  }

  public render() {
    if (this.state.hasError) {
      return (
        <GestureHandlerRootView style={{ flex: 1 }}>
          <View className="flex-1 items-center justify-center bg-[#F6F7F9] px-8">
            <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-[#FDF3F4]">
              <Ionicons name="alert-circle-outline" size={34} color="#C81E32" />
            </View>
            <Text className="text-center text-lg font-bold text-[#111827]">
              잠시 문제가 발생했어요
            </Text>
            <Text className="mt-2 text-center text-sm leading-5 text-[#6B7280]">
              일시적인 화면 오류가 발생했어요.{'\n'}아래 버튼을 눌러 다시 시도해
              주세요.
            </Text>
            <TouchableOpacity
              onPress={this.handleReset}
              activeOpacity={0.85}
              className="mt-6 rounded-2xl bg-[#0F4BB5] px-6 py-3.5"
            >
              <Text className="text-base font-semibold text-white">
                다시 시도하기
              </Text>
            </TouchableOpacity>
          </View>
        </GestureHandlerRootView>
      )
    }

    return this.props.children
  }
}
