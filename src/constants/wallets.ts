// src/constants/wallets.ts
import type { MoneyFlowPoint } from "@/src/types/transactions"
import type { WalletType, CardNetwork, BankAccountType } from "@/src/types/wallets"

export const MOCK_MONEY_FLOW: MoneyFlowPoint[] = [
  { month: "Jan", income: 4200, expenses: 2800 },
  { month: "Feb", income: 3800, expenses: 3100 },
  { month: "Mar", income: 5200, expenses: 2600 },
  { month: "Apr", income: 4800, expenses: 3400 },
  { month: "May", income: 5500, expenses: 2900 },
  { month: "Jun", income: 4100, expenses: 3800 },
]

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  BANK:        "Bank Account",
  CREDIT_CARD: "Credit Card",
  DEBIT_CARD:  "Debit Card",
  CASH:        "Cash",
  E_WALLET:    "E-Wallet",
  INVESTMENT:  "Investment",
  SAVINGS:     "Savings",
}

export function formatCurrency(amount: number): string {
  const formatted = Math.abs(amount).toLocaleString("en-SG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
  return amount < 0 ? `-$${formatted}` : `$${formatted}`
}

export const WALLET_TYPES: {
  type: WalletType
  label: string
  desc: string
  iconName: string
  color: string
}[] = [
  { type: "BANK",        label: "Bank Account", desc: "Savings or checking account", iconName: "Landmark",   color: "#6366f1" },
  { type: "CREDIT_CARD", label: "Credit Card",  desc: "Track credit card spending",  iconName: "CreditCard", color: "#ef4444" },
  { type: "DEBIT_CARD",  label: "Debit Card",   desc: "Linked to your bank account", iconName: "CreditCard", color: "#8b5cf6" },
  { type: "CASH",        label: "Cash",         desc: "Physical cash on hand",       iconName: "Banknote",   color: "#22c55e" },
  { type: "E_WALLET",    label: "E-Wallet",     desc: "GrabPay, PayNow, etc.",       iconName: "Smartphone", color: "#f97316" },
  { type: "INVESTMENT",  label: "Investment",   desc: "Stocks, crypto, funds",       iconName: "TrendingUp", color: "#0ea5e9" },
  { type: "SAVINGS",     label: "Savings Goal", desc: "Dedicated savings account",   iconName: "PiggyBank",  color: "#f59e0b" },
]

export const COLORS = [
  "#6366f1", "#8b5cf6", "#ec4899", "#ef4444",
  "#f97316", "#f59e0b", "#22c55e", "#0ea5e9",
  "#14b8a6", "#64748b",
]

export const CURRENCIES = ["SGD", "USD", "EUR", "GBP", "JPY", "AUD", "MYR", "IDR"]

export const STEPS = ["Type", "Details", "Info", "Review"]

export const CARD_NETWORKS: CardNetwork[] = ["VISA", "MASTERCARD", "AMEX", "JCB", "UNIONPAY", "OTHER"]

export const BANK_ACCOUNT_TYPES: { value: BankAccountType; label: string }[] = [
  { value: "SAVINGS",       label: "Savings"       },
  { value: "CHECKING",      label: "Checking"      },
  { value: "FIXED_DEPOSIT", label: "Fixed Deposit" },
  { value: "CURRENT",       label: "Current"       },
]

export const NEEDS_CARD_INFO = (t: WalletType | "") => t === "CREDIT_CARD" || t === "DEBIT_CARD"
export const NEEDS_BANK_INFO = (t: WalletType | "") => t === "BANK" || t === "SAVINGS"

export const INITIAL_FORM_DATA: import("@/src/types/wallets").WalletFormData = {
  type:           "",
  name:           "",
  currency:       "SGD",
  color:          "",
  balance:        "",
  bankName:       "",
  accountType:    "",
  accountNumber:  "",
  cardNetwork:    "",
  lastFourDigits: "",
  expiryMonth:    "",
  expiryYear:     "",
  cardholderName: "",
  creditLimit:    "",
  statementDay:   "",
  paymentDueDay:  "",
}