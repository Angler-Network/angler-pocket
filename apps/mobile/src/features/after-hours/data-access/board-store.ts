import { type Board, boardSchema } from '@angler-pocket/shared'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { board } from '@/config'

import { readJson } from '../../../platform/storage/json-store'

/** The last board that the backend sent, or null when none is saved, it is not a board any more, or storage fails. */
export async function loadBoard(): Promise<Board | null> {
  return readJson<Board | null>(board.storageKey, boardSchema, null).catch(() => null)
}

export async function saveBoard(latest: Board): Promise<void> {
  try {
    await AsyncStorage.setItem(board.storageKey, JSON.stringify(latest))
  } catch {
    // The next start shows the skeleton instead of this board; nothing to tell the user.
  }
}
