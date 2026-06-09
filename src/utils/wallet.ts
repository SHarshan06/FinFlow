// src/lib/wallets.ts
import { WALLET_TYPES } from "@/src/constants/wallets"
import type { SerializedWallet, WalletFormData, WalletType } from "@/src/types/wallets"

export function walletToFormData(wallet: SerializedWallet): WalletFormData {
  return {
    type:           wallet.type,
    name:           wallet.name,
    currency:       wallet.currency,
    color:          wallet.color          ?? "",
    balance:        String(wallet.balance),
    bankName:       wallet.bankName       ?? "",
    accountType:    wallet.accountType    ?? "",
    accountNumber:  wallet.accountNumber  ?? "",
    cardNetwork:    wallet.cardNetwork    ?? "",
    lastFourDigits: wallet.lastFourDigits ?? "",
    expiryMonth:    wallet.expiryMonth    ? String(wallet.expiryMonth)   : "",
    expiryYear:     wallet.expiryYear     ? String(wallet.expiryYear)    : "",
    cardholderName: wallet.cardholderName ?? "",
    creditLimit:    wallet.creditLimit    ? String(wallet.creditLimit)   : "",
    statementDay:   wallet.statementDay   ? String(wallet.statementDay)  : "",
    paymentDueDay:  wallet.paymentDueDay  ? String(wallet.paymentDueDay) : "",
  }
}

export function buildPreviewWallet(formData: WalletFormData): SerializedWallet {
  return {
    id:         "",
    userId:     "",
    createdAt:  new Date(),
    updatedAt:  new Date(),
    isArchived: false,
    isLiability: false,
    sortOrder:  0,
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
    name:     formData.name     || "New Account",
    type:     (formData.type    || "BANK") as WalletType,
    color:    formData.color    || WALLET_TYPES.find(w => w.type === formData.type)?.color || "#6366f1",
    currency: formData.currency || "SGD",
    balance:  parseFloat(formData.balance) || 0,
    icon:     null,
    note:     null,
  }
}