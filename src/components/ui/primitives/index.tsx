import React, { useEffect, useRef } from 'react'

import { Ionicons } from '@expo/vector-icons'
import {
  ActivityIndicator,
  Animated,
  Easing,
  Text,
  TouchableOpacity,
  View,
  type StyleProp,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native'

import {
  bottomBarLayout,
  chipSizes,
  pressOpacity,
  radius,
  tabularNumsStyle,
  typography,
  useTheme,
  type TypographyVariant,
} from '@/theme'
import { hapticSelection } from '@/utils/haptics'

// ---------------------------------------------------------------------------
// AppText
// ---------------------------------------------------------------------------
export interface AppTextProps extends TextProps {
  variant?: TypographyVariant
  color?: string
  tabular?: boolean
}

export function AppText({
  variant = 'body14',
  color,
  tabular = false,
  style,
  ...rest
}: AppTextProps) {
  const { theme } = useTheme()
  return (
    <Text
      style={[
        typography[variant],
        { color: color ?? theme.text.normal },
        tabular ? tabularNumsStyle : undefined,
        style,
      ]}
      {...rest}
    />
  )
}

// ---------------------------------------------------------------------------
// Card (Surface & 1px line hierarchy — no heavy drop shadows)
// ---------------------------------------------------------------------------
export interface CardProps {
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  layer?: 'layer1' | 'layer2' | 'layer3'
  padded?: boolean
  className?: string
}

export function Card({
  children,
  style,
  layer = 'layer1',
  padded = true,
  className,
}: CardProps) {
  const { theme } = useTheme()
  return (
    <View
      className={className}
      style={[
        {
          backgroundColor: theme.background[layer],
          borderColor: theme.line.normal,
          borderWidth: 1,
          borderRadius: radius.md,
          padding: padded ? 16 : 0,
        },
        style,
      ]}
    >
      {children}
    </View>
  )
}

// ---------------------------------------------------------------------------
// Button (Primary 54px using brand.cta for WCAG AA, Secondary 48px, Ghost)
// ---------------------------------------------------------------------------
export interface ButtonProps {
  title: string
  onPress: () => void
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  disabled?: boolean
  loading?: boolean
  leftIcon?: keyof typeof Ionicons.glyphMap
  style?: StyleProp<ViewStyle>
  textStyle?: StyleProp<TextStyle>
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  leftIcon,
  style,
  textStyle,
}: ButtonProps) {
  const { theme } = useTheme()
  const isDisabled = disabled || loading

  const height = variant === 'primary' ? bottomBarLayout.ctaHeight : 48

  let bgColor = theme.brand.cta
  let fgColor = theme.brand.onBrand
  let borderColor: string | undefined

  if (variant === 'secondary') {
    bgColor = theme.brand.weak
    fgColor = theme.brand.strong
  } else if (variant === 'ghost') {
    bgColor = 'transparent'
    fgColor = theme.text.neutral
    borderColor = theme.line.strong
  } else if (variant === 'danger') {
    bgColor = theme.status.urgent.bg
    fgColor = theme.status.urgent.text
  }

  if (isDisabled) {
    bgColor = theme.background.layer3
    fgColor = theme.text.disable
    borderColor = undefined
  }

  return (
    <TouchableOpacity
      activeOpacity={pressOpacity.button}
      onPress={onPress}
      disabled={isDisabled}
      className="flex-row items-center justify-center gap-2 px-4"
      style={[
        {
          height,
          borderRadius: radius.md,
          backgroundColor: bgColor,
          borderWidth: borderColor ? 1 : 0,
          borderColor,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={fgColor} />
      ) : (
        <>
          {leftIcon && <Ionicons name={leftIcon} size={18} color={fgColor} />}
          <AppText
            variant="body16SemiBold"
            color={fgColor}
            style={textStyle}
            numberOfLines={1}
          >
            {title}
          </AppText>
        </>
      )}
    </TouchableOpacity>
  )
}

// ---------------------------------------------------------------------------
// Chip (Tier 0 badge / Tier 1 filter / Tier 2 control)
// ---------------------------------------------------------------------------
export interface ChipProps {
  label: string
  tier?: 'badge' | 'filter' | 'control'
  active?: boolean
  onPress?: () => void
  onRemove?: () => void
  bgColor?: string
  textColor?: string
  borderColor?: string
  dotColor?: string
  leftIcon?: keyof typeof Ionicons.glyphMap
  tabular?: boolean
  style?: StyleProp<ViewStyle>
}

export function Chip({
  label,
  tier = 'filter',
  active = false,
  onPress,
  onRemove,
  bgColor,
  textColor,
  borderColor,
  dotColor,
  leftIcon,
  tabular = false,
  style,
}: ChipProps) {
  const { theme } = useTheme()
  const spec = chipSizes[tier]

  const resolvedBg =
    bgColor ?? (active ? theme.brand.weak : theme.background.layer3)
  const resolvedText =
    textColor ?? (active ? theme.brand.strong : theme.text.neutral)
  const resolvedBorder =
    borderColor ?? (active ? theme.brand.normal : theme.line.normal)

  const textVariant: TypographyVariant =
    tier === 'badge'
      ? 'caption12SemiBold'
      : tier === 'filter'
        ? active
          ? 'body13SemiBold'
          : 'body13Medium'
        : active
          ? 'body14SemiBold'
          : 'body14Medium'

  const content = (
    <View
      className="flex-row items-center gap-1"
      style={[
        {
          height: spec.height,
          borderRadius: spec.borderRadius,
          paddingHorizontal: spec.paddingHorizontal,
          backgroundColor: resolvedBg,
          borderWidth: tier === 'badge' ? 0 : 1,
          borderColor: resolvedBorder,
        },
        style,
      ]}
    >
      {dotColor && (
        <View
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: dotColor }}
        />
      )}
      {leftIcon && (
        <Ionicons
          name={leftIcon}
          size={tier === 'badge' ? 12 : 14}
          color={resolvedText}
        />
      )}
      <AppText
        variant={textVariant}
        color={resolvedText}
        tabular={tabular}
        numberOfLines={1}
      >
        {label}
      </AppText>
      {onRemove && (
        <TouchableOpacity
          onPress={onRemove}
          hitSlop={{ top: 8, bottom: 8, left: 6, right: 8 }}
          activeOpacity={pressOpacity.icon}
          className="ml-0.5"
        >
          <Ionicons name="close-circle" size={16} color={resolvedText} />
        </TouchableOpacity>
      )}
    </View>
  )

  if (!onPress) return content

  return (
    <TouchableOpacity activeOpacity={pressOpacity.button} onPress={onPress}>
      {content}
    </TouchableOpacity>
  )
}

// ---------------------------------------------------------------------------
// SegmentedControl (Tier 3: 42pt height, 12pt radius)
// ---------------------------------------------------------------------------
export interface SegmentOption<T extends string> {
  value: T
  label: string
  badge?: number
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[]
  value: T
  onChange: (value: T) => void
  style?: StyleProp<ViewStyle>
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  style,
}: SegmentedControlProps<T>) {
  const { theme } = useTheme()

  return (
    <View
      className="flex-row p-1"
      style={[
        {
          height: chipSizes.segment.height,
          borderRadius: chipSizes.segment.borderRadius,
          backgroundColor: theme.background.layer3,
          borderWidth: 1,
          borderColor: theme.line.normal,
        },
        style,
      ]}
    >
      {options.map((opt) => {
        const isActive = opt.value === value
        return (
          <TouchableOpacity
            key={opt.value}
            activeOpacity={pressOpacity.button}
            onPress={() => {
              if (!isActive) hapticSelection()
              onChange(opt.value)
            }}
            className="flex-1 flex-row items-center justify-center gap-1.5"
            style={{
              borderRadius: radius.xs,
              backgroundColor: isActive
                ? theme.background.layer1
                : 'transparent',
            }}
          >
            <AppText
              variant={isActive ? 'body14SemiBold' : 'body14Medium'}
              color={isActive ? theme.brand.strong : theme.text.alternative}
              numberOfLines={1}
            >
              {opt.label}
            </AppText>
            {typeof opt.badge === 'number' && opt.badge > 0 && (
              <View
                className="min-w-[18px] items-center justify-center rounded-full px-1.5"
                style={{
                  height: 18,
                  backgroundColor: isActive
                    ? theme.brand.normal
                    : theme.status.urgent.text,
                }}
              >
                <AppText
                  variant="caption10Bold"
                  color={theme.brand.onBrand}
                  tabular
                >
                  {opt.badge > 99 ? '99+' : opt.badge}
                </AppText>
              </View>
            )}
          </TouchableOpacity>
        )
      })}
    </View>
  )
}

// ---------------------------------------------------------------------------
// StateView (Empty / Error / Loading)
// ---------------------------------------------------------------------------
export interface StateViewProps {
  icon: keyof typeof Ionicons.glyphMap
  title: string
  description?: string
  actionLabel?: string
  onAction?: () => void
  actionLoading?: boolean
  tone?: 'neutral' | 'urgent' | 'brand'
}

export function StateView({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  actionLoading = false,
  tone = 'neutral',
}: StateViewProps) {
  const { theme } = useTheme()

  const iconBg =
    tone === 'urgent'
      ? theme.status.urgent.bg
      : tone === 'brand'
        ? theme.brand.bg
        : theme.background.layer3
  const iconColor =
    tone === 'urgent'
      ? theme.status.urgent.text
      : tone === 'brand'
        ? theme.brand.normal
        : theme.text.alternative

  return (
    <View className="flex-1 items-center justify-center px-8 py-14">
      <View
        className="mb-4 h-16 w-16 items-center justify-center rounded-full"
        style={{ backgroundColor: iconBg }}
      >
        <Ionicons name={icon} size={30} color={iconColor} />
      </View>
      <AppText
        variant="body16Bold"
        color={theme.text.strong}
        className="text-center"
      >
        {title}
      </AppText>
      {description && (
        <AppText
          variant="body14"
          color={theme.text.alternative}
          className="mt-2 text-center"
        >
          {description}
        </AppText>
      )}
      {actionLabel && onAction && (
        <View className="mt-5 w-full max-w-[220px]">
          <Button
            title={actionLabel}
            variant="secondary"
            loading={actionLoading}
            onPress={onAction}
          />
        </View>
      )}
    </View>
  )
}

// ---------------------------------------------------------------------------
// SkeletonBlock (Animated pulse shimmer — native driver)
// ---------------------------------------------------------------------------
function useSkeletonPulse() {
  const opacity = useRef(new Animated.Value(0.45)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 750,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [opacity])

  return opacity
}

export function SkeletonCard() {
  const { theme } = useTheme()
  const opacity = useSkeletonPulse()

  return (
    <Animated.View
      className="px-5 py-4"
      style={{
        opacity,
        borderBottomWidth: 1,
        borderBottomColor: theme.line.neutral,
      }}
    >
      <View
        className="mb-2.5 h-5 w-20 rounded-full"
        style={{ backgroundColor: theme.background.layer2 }}
      />
      <View
        className="mb-2 h-4 w-full rounded"
        style={{ backgroundColor: theme.background.layer2 }}
      />
      <View
        className="mb-2.5 h-4 w-3/4 rounded"
        style={{ backgroundColor: theme.background.layer2 }}
      />
      <View className="flex-row justify-between">
        <View
          className="h-3 w-16 rounded"
          style={{ backgroundColor: theme.background.layer2 }}
        />
        <View
          className="h-3 w-10 rounded"
          style={{ backgroundColor: theme.background.layer2 }}
        />
      </View>
    </Animated.View>
  )
}

export function ScheduleHeroSkeleton() {
  const { theme } = useTheme()
  const opacity = useSkeletonPulse()

  return (
    <Animated.View style={{ opacity }} className="gap-3 py-2">
      <View
        className="h-9 w-28 rounded-lg"
        style={{ backgroundColor: theme.background.layer3 }}
      />
      <View
        className="h-5 w-48 rounded"
        style={{ backgroundColor: theme.background.layer3 }}
      />
      <View
        className="h-3.5 w-40 rounded"
        style={{ backgroundColor: theme.background.layer3 }}
      />
    </Animated.View>
  )
}
