import { getAccounts } from "@/src/actions/accounts"
import { getNetWorthSnapshots } from "@/src/actions/analytics"
import { AccountsClient } from "@/src/components/accounts/AccountsClient"

export default async function AccountsPage() {
  const [accounts, netWorthData] = await Promise.all([
    getAccounts(),
    getNetWorthSnapshots("6m"),
  ])

  return (
    <AccountsClient
      initialAccounts={accounts}
      initialNetWorthData={netWorthData}
    />
  )
}