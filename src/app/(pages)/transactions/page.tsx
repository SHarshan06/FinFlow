import { getTransactions } from "@/src/actions/transactions"
import { getWallets } from "@/src/actions/wallets"
import { getCategories } from "@/src/actions/categories"
import { TransactionsClient } from "@/src/components/transactions/TransactionsClient"

export default async function TransactionsPage() {
  const [transactions, wallets, categories] = await Promise.all([
    getTransactions(),
    getWallets(),
    getCategories(),
  ])

  return (
    <TransactionsClient
      initialTransactions={transactions}
      wallets={wallets}
      categories={categories}
    />
  )
}