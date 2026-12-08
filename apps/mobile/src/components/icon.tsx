import type { ComponentProps } from 'react'
import Ionicons from '@expo/vector-icons/Ionicons'
import { withUniwind } from 'uniwind'

// Takes the color from a theme token: <Icon colorClassName="accent-app-muted" name="chevron-forward" />
export const Icon = withUniwind(Ionicons)
export type IconName = ComponentProps<typeof Ionicons>['name']
