// src/app/(pages)/transactions/page.tsx
import { Suspense } from "react"
import { TransactionsClient } from "@/src/components/transactions/TransactionsClient"
import { getTransactions } from "@/src/actions/transactions"
import { getAccounts } from "@/src/actions/accounts"
import { getCategories } from "@/src/actions/categories"

export default async function TransactionsPage() {
  const [transactions, accounts, categories] = await Promise.all([
    getTransactions(),
    getAccounts(),
    getCategories(),
  ])

  return (
    <Suspense fallback={null}>
      <TransactionsClient
        initialTransactions={transactions}
        accounts={accounts}
        categories={categories}
      />
    </Suspense>
  )
}