// src/lib/accounts.ts
import { ACCOUNT_TYPES } from "@/src/constants/accounts"
import type { SerializedAccount, AccountFormData, AccountType } from "@/src/types/accounts"

export function accountToFormData(account: SerializedAccount): AccountFormData {
  return {
    type:           account.type,
    name:           account.name,
    color:          account.color          ?? "",
    balance:        String(account.balance),
    // Bank fields
    bankName:       account.bankName       ?? "",
    accountType:    account.accountType    ?? "",
    accountNumber:  account.accountNumber  ?? "",
    // Card fields
    cardNetwork:    account.cardNetwork    ?? "",
    lastFourDigits: account.lastFourDigits ?? "",
    expiryMonth:    account.expiryMonth    ? String(account.expiryMonth)  : "",
    expiryYear:     account.expiryYear     ? String(account.expiryYear)   : "",
    cardholderName: account.cardholderName ?? "",
    creditLimit:    account.creditLimit    ? String(account.creditLimit)  : "",
    statementDay:   account.statementDay   ? String(account.statementDay) : "",
    paymentDueDay:  account.paymentDueDay  ? String(account.paymentDueDay): "",
  }
}

export function buildPreviewAccount(formData: AccountFormData): SerializedAccount {
  return {
    id:             "",
    userId:         "",
    createdAt:      new Date(),
    updatedAt:      new Date(),
    isArchived:     false,
    isLiability:    false,
    sortOrder:      0,
    deletedAt:      null,
    detailType:     null,
    cardNetwork:    null,
    cardType:       null,
    lastFourDigits: null,
    expiryMonth:    null,
    expiryYear:     null,
    cardholderName: null,
    creditLimit:    null,
    statementDay:   null,
    paymentDueDay:  null,
    bankName:       null,
    accountType:    null,
    accountNumber:  null,
    name:    formData.name  || "New Account",
    type:    (formData.type || "BANK") as AccountType,
    color:   formData.color || ACCOUNT_TYPES.find(a => a.type === formData.type)?.color || "#6366f1",
    balance: parseFloat(formData.balance) || 0,
    icon:    null,
    note:    null,
  }
}