import { getRecurringTransactions } from "@/src/actions/recurring"
import { getAccounts }              from "@/src/actions/accounts"
import { getCategories }            from "@/src/actions/categories"
import { RecurringClient }          from "@/src/components/recurring/RecurringClient"

export default async function RecurringPage() {
  const [recurrings, accounts, categories] = await Promise.all([
    getRecurringTransactions(),
    getAccounts(),
    getCategories(),
  ])

  return (
    <RecurringClient
      initialRecurrings={recurrings}
      accounts={accounts}
      categories={categories}
    />
  )
}