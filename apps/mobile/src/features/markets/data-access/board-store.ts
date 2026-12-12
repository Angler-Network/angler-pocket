import { type Board, boardSchema } from '@angler-pocket/shared'
import AsyncStorage from '@react-native-async-storage/async-storage'

import { board } from '@/config'

/** The last board that the backend sent, or null when none is saved, it is not a board any more, or storage fails. */
export async function loadBoard(): Promise<Board | null> {
  try {
    const raw = await AsyncStorage.getItem(board.storageKey)
    if (raw === null) return null
    const parsed = boardSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export async function saveBoard(latest: Board): Promise<void> {
  try {
    await AsyncStorage.setItem(board.storageKey, JSON.stringify(latest))
  } catch {
    // The next start shows the skeleton instead of this board; nothing to tell the user.
  }
}
