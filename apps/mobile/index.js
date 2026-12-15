// index.js
import './polyfill'
import './src/features/alerts/data-access/poll/alerts-task'
import { registerWidgetTaskHandler } from 'react-native-android-widget'

import { widgetTaskHandler } from './src/features/widget/data-access/widget-task-handler'
import 'expo-router/entry'

registerWidgetTaskHandler(widgetTaskHandler)
