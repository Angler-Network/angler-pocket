import AsyncStorage from '@react-native-async-storage/async-storage'

import { alertRules } from '@/config'

import { type AlertRule, type AlertRules, alertRulesSchema, NO_RULES, withRule } from '../../util/alert-rules'

/** The saved rules; data that is not valid reads as none. Rejects when storage cannot be read, so a poll does not alert blind. */
export async function readAlertRules(): Promise<AlertRules> {
  const raw = await AsyncStorage.getItem(alertRules.storageKey)
  if (raw === null) return NO_RULES
  try {
    const parsed = alertRulesSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : NO_RULES
  } catch {
    return NO_RULES
  }
}

// Each change reads the saved rules, so two taps in a row must not run at the same time and drop one of them.
let queue: Promise<unknown> = Promise.resolve()

/** Saves the rule of one stock after the changes before it are done; resolves to all the saved rules. */
export function saveAlertRule(ticker: string, rule: AlertRule): Promise<AlertRules> {
  const result = queue.then(async () => {
    const next = withRule(await readAlertRules().catch(() => NO_RULES), ticker, rule)
    await AsyncStorage.setItem(alertRules.storageKey, JSON.stringify(next))
    return next
  })
  queue = result.catch(() => undefined)
  return result
}
