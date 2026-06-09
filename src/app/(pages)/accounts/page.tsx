import { getWallets } from "@/src/actions/wallets"
import { WalletsClient } from "@/src/components/accounts/WalletsClient"

export default async function WalletsPage() {
  const wallets = await getWallets()

  return <WalletsClient initialWallets={wallets} />
}