import { create } from 'zustand'

/** Result of the caller's Google-linked create (keeps the Google contact attached). */
export interface BotLinkedCustomer {
  idCustomer: number
  customerName: string
  /** False when the customer already existed (existing link or phone match). */
  created: boolean
  /** False when Google did not accept the `#<IDCustomer>` family-name tag. */
  googleTagged?: boolean
}

/**
 * Fields the staff member corrected on a draft before saving. Anything set here is
 * written instead of the model's (or Google's) value.
 */
export interface BotCustomerOverrides {
  firstname: string
  lastname: string | null
  phone1: string | null
  phone2: string | null
  city: string | null
  address: string | null
  email: string | null
}

/**
 * A question the sheet sends as soon as it opens, handed over by the page the
 * staff member tapped (e.g. the Google Contacts picker's per-row create button).
 */
export interface BotChatSeed {
  /** Message sent on open — built from the record that was tapped. */
  text: string
  /** Google contact this draft belongs to; the customer must stay linked to it. */
  googleResourceName?: string
  /**
   * Google-linked create owned by the caller (it holds the OAuth session).
   * `overrides` carries the staff member's edits from the review card.
   * Returns null when it could not run, so the sheet can fall back to a plain
   * create and say the record is not linked.
   */
  createLinkedCustomer?: (
    resourceName: string,
    overrides?: BotCustomerOverrides,
  ) => Promise<BotLinkedCustomer | null>
}

interface BotChatState {
  isOpen: boolean
  seed: BotChatSeed | null
  open: () => void
  /** Open with a pre-filled question (sent immediately by the sheet). */
  openWith: (seed: BotChatSeed) => void
  /** The sheet took the seed — it must never be replayed on a later open. */
  consumeSeed: () => void
  close: () => void
}

export const useBotChatStore = create<BotChatState>((set) => ({
  isOpen: false,
  seed: null,
  open: () => set({ isOpen: true, seed: null }),
  openWith: (seed) => set({ isOpen: true, seed }),
  consumeSeed: () => set({ seed: null }),
  close: () => set({ isOpen: false, seed: null }),
}))
