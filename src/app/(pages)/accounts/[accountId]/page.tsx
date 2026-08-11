import { notFound } from "next/navigation"
import { getAccounts, getAccountById } from "@/src/actions/accounts"
import { getAccountBalanceDailyHistory, getSpendingBreakdown } from "@/src/actions/analytics"
import { getCategories } from "@/src/actions/categories"
import { AccountDetailsPageClient } from "@/src/components/accounts/DetailsSheet/DetailsClient"

interface PageProps {
  params: Promise<{ accountId: string }>
}

export default async function AccountDetailsPage({ params }: PageProps) {
  const { accountId } = await params

  const [account, allAccounts, categories] = await Promise.all([
    getAccountById(accountId).catch(() => null),
    getAccounts(),
    getCategories(),
  ])

  if (!account) notFound()

  const [balanceHistory, spendingBreakdown] = await Promise.all([
    getAccountBalanceDailyHistory(accountId, "1m"),
    getSpendingBreakdown("1m", accountId),
  ])

  return (
    <AccountDetailsPageClient
      account={account}
      allAccounts={allAccounts}
      categories={categories}
      initialBalanceHistory={balanceHistory}
      initialSpendingBreakdown={spendingBreakdown}
    />
  )
}