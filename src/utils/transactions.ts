// src/lib/transactions.ts
import type { SerializedTransaction, TransactionFormData } from "@/src/types/transactions"

export interface DisplayRow {
  id:              string
  type:            SerializedTransaction["type"]
  name:            string | null
  amount:          number
  date:            Date | string
  category:        SerializedTransaction["category"]
  account:         SerializedTransaction["account"]
  toAccount:       SerializedTransaction["account"] | null
  note?:           string | null
  transferFee?:    number | null
  originalAmount?: number | null
  finalAmount?:    number | null
  recurringId?:    string | null
  status:          SerializedTransaction["status"]
  tags:            SerializedTransaction["tags"]
  splits:          SerializedTransaction["splits"]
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
        const from = (tx.transferFromId && tx.transferToId) ? tx : pair
        rows.push({
          id:             from.id,
          type:           "TRANSFER",
          name:           from.name,
          amount:         from.amount,
          date:           from.date,
          category:       null,
          account:        from.account,
          toAccount:      from.toAccount,
          note:           from.note,
          transferFee:    from.transferFee,
          originalAmount: from.originalAmount,
          finalAmount:    from.finalAmount,
          recurringId:    from.recurringId,
          status:         from.status,
          tags:           from.tags,
          splits:         from.splits,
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
      account:        tx.account,
      toAccount:      null,
      note:           tx.note,
      transferFee:    null,
      originalAmount: tx.originalAmount,
      finalAmount:    tx.finalAmount,
      recurringId:    tx.recurringId,
      status:         tx.status,
      tags:           tx.tags,
      splits:         tx.splits,
    })
  }

  return rows
}

export function txToFormData(tx: SerializedTransaction): TransactionFormData {
  return {
    type:        tx.type,
    name:        tx.name        ?? "",
    amount:      String(tx.amount),
    accountId:   tx.type === "TRANSFER" ? (tx.transferFromId ?? tx.accountId) : tx.accountId,
    categoryId:  tx.categoryId  ?? "",
    date:        tx.date instanceof Date
                   ? tx.date.toISOString().split("T")[0]
                   : String(tx.date).split("T")[0],
    note:        tx.note        ?? "",
    status:      tx.status,
    toAccountId: tx.transferToId ?? "",
    transferFee: tx.transferFee ? String(tx.transferFee) : "",
    tagIds:      tx.tags?.map(t => t.id)  ?? [],
    splits:      tx.splits?.map(sp => ({
      categoryId: sp.categoryId ?? undefined,
      amount:     String(sp.amount),
      note:       sp.note ?? undefined,
    })) ?? [],
  }
}