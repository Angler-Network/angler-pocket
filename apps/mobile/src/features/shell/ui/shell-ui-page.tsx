import { ScrollView, View, type ScrollViewInstance, type ScrollViewProps } from 'react-native'
import type { PropsWithChildren, ReactNode, RefObject } from 'react'
import { cn } from '@/lib/cn'

type ShellUiPageProps = PropsWithChildren<{
  contentClassName?: string
  /** Pinned under the scrolling content, for the actions of a screen. */
  footer?: ReactNode
  refreshControl?: ScrollViewProps['refreshControl']
  /** For a screen that scrolls itself, for example to a result that has just appeared. */
  scrollRef?: RefObject<ScrollViewInstance | null>
  onContentSizeChange?: ScrollViewProps['onContentSizeChange']
}>

export function ShellUiPage({
  children,
  contentClassName,
  footer,
  onContentSizeChange,
  refreshControl,
  scrollRef,
}: ShellUiPageProps) {
  return (
    <View className="flex-1 bg-app-panel">
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center px-4 py-3"
        contentInsetAdjustmentBehavior="automatic"
        // With the keyboard open, the first tap on a button must press it; otherwise the tap only closes the keyboard.
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={onContentSizeChange}
        ref={scrollRef}
        refreshControl={refreshControl}
      >
        <View className={cn('w-full max-w-content gap-5', contentClassName)}>{children}</View>
      </ScrollView>
      {footer}
    </View>
  )
}
