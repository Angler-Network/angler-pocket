import AsyncStorage from '@react-native-async-storage/async-storage'

import { alertRules } from '@/config'

import { createSerialQueue, readJson } from '../../../../platform/storage/json-store'

import { type AlertRule, type AlertRules, alertRulesSchema, NO_RULES, withRule } from '../../util/alert-rules'

/** The saved rules; data that is not valid reads as none. Rejects when storage cannot be read, so a poll does not alert blind. */
export async function readAlertRules(): Promise<AlertRules> {
  return readJson(alertRules.storageKey, alertRulesSchema, NO_RULES)
}

// Each change reads the saved rules, so two taps in a row must not run at the same time and drop one of them.
const enqueue = createSerialQueue()

/** Saves the rule of one stock after the changes before it are done; resolves to all the saved rules. */
export function saveAlertRule(ticker: string, rule: AlertRule): Promise<AlertRules> {
  return enqueue(async () => {
    const next = withRule(await readAlertRules().catch(() => NO_RULES), ticker, rule)
    await AsyncStorage.setItem(alertRules.storageKey, JSON.stringify(next))
    return next
  })
}
