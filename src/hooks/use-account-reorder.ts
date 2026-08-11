import * as React from "react"
import { reorderAccounts } from "@/src/actions/accounts"
import type { SerializedAccount } from "@/src/types/accounts"

interface UseAccountReorderOptions {
  accounts:  SerializedAccount[]
  onReorder: (accounts: SerializedAccount[]) => void
}

export function useAccountReorder({ accounts, onReorder }: UseAccountReorderOptions) {
  const [list, setList] = React.useState<SerializedAccount[]>(accounts)

  React.useEffect(() => { setList(accounts) }, [accounts])

  // accountId is the dragged item; newOrderedIds is the new order for its group
  async function handleReorder(accountId: string, newOrderedIds: string[]) {
    const idToAccount = new Map(list.map(a => [a.id, a]))
    const reorderedGroup = newOrderedIds.map(id => idToAccount.get(id)!).filter(Boolean)

    let groupIndex = 0
    const next = list.map(a =>
      newOrderedIds.includes(a.id) ? reorderedGroup[groupIndex++] : a
    )

    setList(next)
    onReorder(next)

    try {
      await reorderAccounts(newOrderedIds)
    } catch (err) {
      setList(list)
      onReorder(list)
    }
  }

  return { list, handleReorder }
}