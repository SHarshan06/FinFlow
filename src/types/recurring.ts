// src/types/recurring.ts
import type {
  RecurringFrequency,
  RecurringTransaction,
  Goal,
} from "../../generated/prisma/client"
import type { SerializedWallet } from "./wallets"
import type { CategoryWithParent } from "./categories"
import type { serializeRecurring } from "@/src/lib/serializers"

export type { RecurringFrequency, RecurringTransaction }

export type SerializedRecurring = ReturnType<typeof serializeRecurring>

export type RecurringWithRelations = RecurringTransaction & {
  wallet?:   SerializedWallet | null
  category?: CategoryWithParent | null
  goal?:     Goal | null
}

// ─── Action shape ─────────────────────────────────────────────────────────────
export type RecurringActionData = {
  type:           "INCOME" | "EXPENSE" | ""
  name:           string
  amount:         string
  walletId:       string
  categoryId:     string
  frequency:      RecurringFrequency | ""
  customDays:     string
  startDate:      string
  endDate:        string
  maxOccurrences: string
  note:           string
}

export const INITIAL_RECURRING_ACTION_DATA: RecurringActionData = {
  type:           "",
  name:           "",
  amount:         "",
  walletId:       "",
  categoryId:     "",
  frequency:      "",
  customDays:     "",
  startDate:      new Date().toISOString().split("T")[0],
  endDate:        "",
  maxOccurrences: "",
  note:           "",
}

// ─── UI shape ─────────────────────────────────────────────────────────────────
export type RecurringUIData = {
  enabled:        boolean
  frequency:      RecurringFrequency | ""
  customDays:     string
  endDate:        string
  maxOccurrences: string
}

export const RECURRING_UI_DEFAULT: RecurringUIData = {
  enabled:        false,
  frequency:      "MONTHLY",
  customDays:     "",
  endDate:        "",
  maxOccurrences: "",
}