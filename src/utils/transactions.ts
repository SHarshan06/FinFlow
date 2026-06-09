// src/lib/transactions.ts
import type { SerializedTransaction, TransactionFormData } from "@/src/types/transactions"

export interface DisplayRow {
  id:              string
  type:            SerializedTransaction["type"]
  name:            string | null
  amount:          number
  date:            Date | string
  category:        SerializedTransaction["category"]
  wallet:          SerializedTransaction["wallet"]
  toWallet:        SerializedTransaction["wallet"] | null
  note?:           string | null
  transferFee?:    number | null
  amountReceived?: number | null
  originalAmount?: number | null
  finalAmount?:    number | null
  recurringId?:    string | null
}

export function buildDisplayRows(transactions: SerializedTransaction[]): DisplayRow[] {
  const seen = new Set<string>()
  const rows: DisplayRow[] = []

  for (const tx of transactions) {
    if (seen.has(tx.id)) continue

    if (tx.type === "TRANSFER" && tx.transferPairId) {
      const pair = transactions.find(t => t.id === tx.transferPairId)
      if (pair) {
        seen.add(tx.id)
        seen.add(pair.id)
        // Outgoing leg has BOTH transferFromId and transferToId set
        const from = (tx.transferFromId && tx.transferToId) ? tx : pair
        rows.push({
          id:             from.id,
          type:           "TRANSFER",
          name:           from.name,
          amount:         from.amount,
          date:           from.date,
          category:       null,
          wallet:         from.wallet,
          toWallet:       from.toWallet,
          note:           from.note,
          transferFee:    from.transferFee,
          amountReceived: from.amountReceived,
          originalAmount: from.originalAmount,
          finalAmount:    from.finalAmount,
          recurringId:    from.recurringId,
        })
        continue
      }
    }

    seen.add(tx.id)
    rows.push({
      id:             tx.id,
      type:           tx.type,
      name:           tx.name,
      amount:         tx.amount,
      date:           tx.date,
      category:       tx.category,
      wallet:         tx.wallet,
      toWallet:       null,
      note:           tx.note,
      transferFee:    null,
      amountReceived: null,
      originalAmount: tx.originalAmount,
      finalAmount:    tx.finalAmount,
      recurringId:    tx.recurringId,
    })
  }

  return rows
}

export function txToFormData(tx: SerializedTransaction): TransactionFormData {
  return {
    type:           tx.type,
    name:           tx.name           ?? "",
    amount:         String(tx.amount),
    walletId:       tx.walletId,
    categoryId:     tx.categoryId     ?? "",
    date:           tx.date instanceof Date
                      ? tx.date.toISOString().split("T")[0]
                      : String(tx.date).split("T")[0],
    note:           tx.note           ?? "",
    toWalletId:     tx.transferToId   ?? "",
    transferFee:    tx.transferFee    ? String(tx.transferFee)    : "",
    amountReceived: tx.amountReceived ? String(tx.amountReceived) : "",
  }
}