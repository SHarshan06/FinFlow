// src/types/recurring.ts
import type {
  RecurringFrequency,
  RecurringTransaction,
  Goal,
} from "../../generated/prisma/client"
import type { SerializedAccount } from "./accounts"
import type { CategoryWithParent } from "./categories"
import type { serializeRecurring } from "@/src/lib/serializers"

export type { RecurringFrequency, RecurringTransaction }

export type SerializedRecurring = ReturnType<typeof serializeRecurring>

export type RecurringWithRelations = RecurringTransaction & {
  account?:  SerializedAccount | null
  category?: CategoryWithParent | null
  goal?:     Goal | null
}

// ─── Action shape ─────────────────────────────────────────────────────────────
export type RecurringFormData = {
  type:           "INCOME" | "EXPENSE" | ""
  name:           string
  amount:         string
  accountId:      string
  categoryId:     string
  goalId:         string
  frequency:      RecurringFrequency | ""
  customDays:     string
  startDate:      string
  endDate:        string
  maxOccurrences: string
  note:           string
}

export const INITIAL_RECURRING_FORM_DATA: RecurringFormData = {
  type:           "",
  name:           "",
  amount:         "",
  accountId:      "",
  categoryId:     "",
  goalId:         "",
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