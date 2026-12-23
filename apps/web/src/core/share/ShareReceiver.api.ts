//#region web/src/core/share/ShareReceiver.api.ts
/**
 * ShareReceiver.api — thin wrapper over the project-local `ShareReceiver`
 * Capacitor plugin (apps/web/android/…/ShareReceiverPlugin.java).
 *
 * Android share sheet (ACTION_SEND text/plain) → WasRef:
 *   - cold start: getInitialSharedText() reads the pending EXTRA_TEXT once
 *   - warm share: onSharedText(callback) listens for the `shared` event
 * Outside the Android shell both helpers are no-ops.
 */
//#endregion

import { Capacitor, registerPlugin } from '@capacitor/core'

export interface SharedTextPayload {
  text?: string
}

interface ShareReceiverPlugin {
  getShared(): Promise<SharedTextPayload>
  addListener(
    eventName: 'shared',
    listener: (data: SharedTextPayload) => void,
  ): Promise<{ remove: () => Promise<void> }>
}

const ShareReceiver = registerPlugin<ShareReceiverPlugin>('ShareReceiver')

/** True only where the native plugin exists (Android Capacitor shell). */
export function isShareReceiverSupported(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android'
}

/** Text that launched the app via the share sheet (cold start), consumed once. */
export async function getInitialSharedText(): Promise<string | null> {
  if (!isShareReceiverSupported()) return null
  try {
    const result = await ShareReceiver.getShared()
    const text = result?.text?.trim()
    return text || null
  } catch {
    return null
  }
}

/** Subscribe to shares arriving while the app is already running. */
export async function onSharedText(callback: (text: string) => void): Promise<() => void> {
  if (!isShareReceiverSupported()) return () => {}
  const handle = await ShareReceiver.addListener('shared', (data) => {
    const text = data.text?.trim()
    if (text) callback(text)
  })
  return () => {
    void handle.remove()
  }
}
