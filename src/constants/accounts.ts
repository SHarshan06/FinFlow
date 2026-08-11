// src/constants/accounts.ts
import type { AccountType, CardNetwork, BankAccountType } from "@/src/types/accounts"

export const ACCOUNT_TYPE_LABELS: Record<AccountType, string> = {
  BANK:        "Bank Account",
  CREDIT_CARD: "Credit Card",
  DEBIT_CARD:  "Debit Card",
  CASH:        "Cash",
  E_WALLET:    "E-Wallet",
  INVESTMENT:  "Investment",
  SAVINGS:     "Savings",
  LOAN:        "Loan",
  OTHER:       "Other",
}

export function formatCurrency(amount: number): string {
  const formatted = Math.abs(amount).toLocaleString("en-SG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return amount < 0 ? `-$${formatted}` : `$${formatted}`
}

export const ACCOUNT_TYPES: {
  type:     AccountType
  label:    string
  desc:     string
  iconName: string
  color:    string
}[] = [
  { type: "BANK",        label: "Bank Account", desc: "Savings or checking account",  iconName: "Landmark",   color: "#6366f1" },
  { type: "CREDIT_CARD", label: "Credit Card",  desc: "Track credit card spending",   iconName: "CreditCard", color: "#ef4444" },
  { type: "DEBIT_CARD",  label: "Debit Card",   desc: "Linked to your bank account",  iconName: "CreditCard", color: "#8b5cf6" },
  { type: "CASH",        label: "Cash",         desc: "Physical cash on hand",        iconName: "Banknote",   color: "#22c55e" },
  { type: "E_WALLET",    label: "E-Wallet",     desc: "GrabPay, PayNow, etc.",        iconName: "Smartphone", color: "#f97316" },
  { type: "INVESTMENT",  label: "Investment",   desc: "Stocks, crypto, funds",        iconName: "TrendingUp", color: "#0ea5e9" },
  { type: "SAVINGS",     label: "Savings Goal", desc: "Dedicated savings account",    iconName: "PiggyBank",  color: "#f59e0b" },
  { type: "LOAN",        label: "Loan",         desc: "Track loan balances",          iconName: "HandCoins",  color: "#ec4899" },
  { type: "OTHER",       label: "Other",        desc: "Any other account type",       iconName: "Wallet",     color: "#64748b" },
]

export const COLORS = [
  "#6366F1", // Indigo
  "#8B5CF6", // Violet
  "#EC4899", // Pink
  "#EF4444", // Red
  "#F97316", // Orange
  "#F59E0B", // Amber
  "#EAB308", // Yellow
  "#84CC16", // Lime
  "#22C55E", // Green
  "#10B981", // Emerald
  "#14B8A6", // Teal
  "#06B6D4", // Cyan
  "#0EA5E9", // Sky
  "#3B82F6", // Blue
  "#A855F7", // Purple
  "#D946EF", // Fuchsia
  "#F43F5E", // Rose
  "#64748B", // Slate
  "#78716C", // Stone
  "#0F766E", // Deep Teal
]

export const CARD_NETWORKS: CardNetwork[] = ["VISA", "MASTERCARD", "AMEX", "JCB", "UNIONPAY", "OTHER"]

export const BANK_ACCOUNT_TYPES: { value: BankAccountType; label: string }[] = [
  { value: "SAVINGS",       label: "Savings"       },
  { value: "CHECKING",      label: "Checking"      },
  { value: "FIXED_DEPOSIT", label: "Fixed Deposit" },
  { value: "CURRENT",       label: "Current"       },
]

export const NEEDS_CARD_INFO = (t: AccountType | "") => t === "CREDIT_CARD" || t === "DEBIT_CARD"
export const NEEDS_BANK_INFO = (t: AccountType | "") => t === "BANK" || t === "SAVINGS" || t === "LOAN"
export const NEEDS_LOAN_INFO = (t: AccountType | "") => t === "LOAN"

export const INITIAL_ACCOUNT_FORM_DATA: import("@/src/types/accounts").AccountFormData = {
  type:           "",
  name:           "",
  color:          "",
  balance:        "",
  // Bank fields
  bankName:       "",
  accountType:    "",
  accountNumber:  "",
  // Card fields
  cardNetwork:    "",
  lastFourDigits: "",
  expiryMonth:    "",
  expiryYear:     "",
  cardholderName: "",
  creditLimit:    "",
  statementDay:   "",
  paymentDueDay:  "",
}