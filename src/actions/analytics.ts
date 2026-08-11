"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import { getRangeSince, type DateRange } from "@/src/lib/date-range"

async function getDbUser() {
  let clerkId: string | null
  try {
    const session = await auth()
    clerkId = session.userId
  } catch {
    throw new Error("Unauthorized")
  }

  if (!clerkId) throw new Error("Unauthorized")

  const user = await prisma.user.findUnique({ where: { clerkId } })
  if (!user) throw new Error("Unauthorized")

  return user
}

// ─────────────────────────────────────────────────────────────────────────────
// Account balance history + stats
// ─────────────────────────────────────────────────────────────────────────────

export type AccountBalanceDailyPoint = {
  day:     string
  date:    string
  balance: number
}

export type AccountBalanceStats = {
  periodIncome:  number
  periodExpense: number
  avgBalance:    number
  netChange:     number
}

export type AccountBalanceDailyResult = {
  points: AccountBalanceDailyPoint[]
  stats:  AccountBalanceStats
}

export async function getAccountBalanceDailyHistory(
  accountId: string,
  range: DateRange = "1m"
): Promise<AccountBalanceDailyResult> {
  const user = await getDbUser()

  const account = await prisma.account.findFirst({
    where:  { id: accountId, userId: user.id, deletedAt: null },
    select: { id: true, balance: true, createdAt: true },
  })
  if (!account) throw new Error("Account not found")

  const currentBalance = account.balance.toNumber()

  const now   = new Date()
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999))
  const since = getRangeSince(range, now)

  const transactions = await prisma.transaction.findMany({
    where: {
      userId:    user.id,
      deletedAt: null,
      date:      { gte: since, lte: today },
      OR: [
        { accountId },
        { transferFromId: accountId },
        { transferToId:   accountId },
      ],
    },
    select: {
      accountId:      true,
      type:           true,
      amount:         true,
      transferFee:    true,
      transferFromId: true,
      transferToId:   true,
      date:           true,
    },
  })

  // Daily buckets from `since` through `today`, newest first — all in UTC so
  // bucket keys line up with how transaction dates are stored (date-only
  // strings are parsed as UTC midnight).
  const buckets: string[] = []
  const cursor = new Date(today)
  while (cursor >= since) {
    buckets.push(
      `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}-${String(cursor.getUTCDate()).padStart(2, "0")}`
    )
    cursor.setUTCDate(cursor.getUTCDate() - 1)
  }

  const flowByBucket = new Map<string, number>()
  for (const b of buckets) flowByBucket.set(b, 0)

  // Income/expense totals for the SAME window as the chart/range picker
  let periodIncome  = 0
  let periodExpense = 0

  for (const tx of transactions) {
    const txDate = new Date(tx.date)
    const bucket = `${txDate.getUTCFullYear()}-${String(txDate.getUTCMonth() + 1).padStart(2, "0")}-${String(txDate.getUTCDate()).padStart(2, "0")}`
    const amount = tx.amount.toNumber()
    const fee    = tx.transferFee?.toNumber() ?? 0
    let   delta  = 0

    if (tx.type === "INCOME" && tx.accountId === accountId) {
      delta = amount
      periodIncome += amount
    } else if (tx.type === "EXPENSE" && tx.accountId === accountId) {
      delta = -amount
      periodExpense += amount
    } else if (tx.type === "TRANSFER") {
      if (tx.transferFromId === accountId) {
        delta = -(amount + fee)
      } else if (tx.transferToId === accountId) {
        delta = amount
      }
    }

    if (flowByBucket.has(bucket)) {
      flowByBucket.set(bucket, (flowByBucket.get(bucket) ?? 0) + delta)
    }
  }

  const accountCreatedDay = Date.UTC(
    account.createdAt.getUTCFullYear(),
    account.createdAt.getUTCMonth(),
    account.createdAt.getUTCDate(),
  )

  // Walk buckets newest -> oldest, reconstructing balance backwards from the
  // current live balance, skipping days before the account existed.
  const points: AccountBalanceDailyPoint[] = []
  let running = currentBalance

  for (const bucket of buckets) {
    const [y, m, d] = bucket.split("-").map(Number)
    const dayTimestamp = Date.UTC(y, m - 1, d)

    if (dayTimestamp >= accountCreatedDay) {
      points.push({
        day:     new Date(dayTimestamp).toLocaleString("default", { month: "short", day: "numeric", timeZone: "UTC" }),
        date:    new Date(dayTimestamp).toISOString(),
        balance: Math.round(running * 100) / 100,
      })
    }

    running -= flowByBucket.get(bucket) ?? 0
  }

  const ordered = points.reverse()

  const avgBalance = ordered.length
    ? Math.round((ordered.reduce((s, p) => s + p.balance, 0) / ordered.length) * 100) / 100
    : 0

  const netChange = ordered.length >= 2
    ? Math.round((ordered[ordered.length - 1].balance - ordered[0].balance) * 100) / 100
    : 0

  return {
    points: ordered,
    stats: {
      periodIncome:  Math.round(periodIncome  * 100) / 100,
      periodExpense: Math.round(periodExpense * 100) / 100,
      avgBalance,
      netChange,
    },
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Spending breakdown
// ─────────────────────────────────────────────────────────────────────────────

export type CategorySpendPoint = {
  id:      string
  name:    string
  color:   string
  icon:    string | null
  amount:  number
  percent: number
}

export type SpendingBreakdownResult = {
  total:      number
  categories: CategorySpendPoint[]
}

export async function getSpendingBreakdown(
  range: DateRange = "1m",
  accountId?: string,
): Promise<SpendingBreakdownResult> {
  const user = await getDbUser()

  const now   = new Date()
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 23, 59, 59, 999))
  const since = getRangeSince(range, now)

  const transactions = await prisma.transaction.findMany({
    where: {
      userId:    user.id,
      type:      "EXPENSE",
      deletedAt: null,
      date:      { gte: since, lte: today },
      ...(accountId && { accountId }),
    },
    select: {
      amount:   true,
      category: {
        select: {
          id:       true,
          name:     true,
          color:    true,
          icon:     true,
          parentId: true,
          parent: {
            select: { id: true, name: true, color: true, icon: true },
          },
        },
      },
      splits: {
        select: {
          amount:   true,
          category: {
            select: {
              id:       true,
              name:     true,
              color:    true,
              icon:     true,
              parentId: true,
              parent: {
                select: { id: true, name: true, color: true, icon: true },
              },
            },
          },
        },
      },
    },
  })

  const map = new Map<string, { name: string; color: string; icon: string | null; amount: number }>()

  const addToMap = (id: string, name: string, color: string | null, icon: string | null, amount: number) => {
    const existing = map.get(id)
    map.set(id, {
      name,
      color:  color ?? "#888888",
      icon,
      amount: (existing?.amount ?? 0) + amount,
    })
  }

  for (const tx of transactions) {
    // If splits exist, use them instead of the top-level category
    if (tx.splits && tx.splits.length > 0) {
      for (const split of tx.splits) {
        const cat    = split.category
        const amount = split.amount.toNumber()

        if (!cat) {
          addToMap("__uncategorized__", "Uncategorized", "#888888", null, amount)
          continue
        }

        const root = cat.parent ?? cat
        addToMap(root.id, root.name, root.color, root.icon, amount)
      }
      continue
    }

    // No splits — use top-level category as before
    const cat    = tx.category
    const amount = tx.amount.toNumber()

    if (!cat) {
      addToMap("__uncategorized__", "Uncategorized", "#888888", null, amount)
      continue
    }

    const root = cat.parent ?? cat
    addToMap(root.id, root.name, root.color, root.icon, amount)
  }

  const total = [...map.values()].reduce((s, c) => s + c.amount, 0)

  const categories: CategorySpendPoint[] = [...map.entries()]
    .map(([id, c]) => ({
      id,
      name:    c.name,
      color:   c.color,
      icon:    c.icon,
      amount:  Math.round(c.amount * 100) / 100,
      percent: total > 0 ? Math.round((c.amount / total) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount)

  return { total: Math.round(total * 100) / 100, categories }
}

// ─────────────────────────────────────────────────────────────────────────────
// Net worth snapshots
// ─────────────────────────────────────────────────────────────────────────────

// Internal helper (no auth — accepts userId directly)
async function recordNetWorthSnapshotForUser(userId: string) {
  const accounts = await prisma.account.findMany({
    where:  { userId, deletedAt: null, isArchived: false },
    select: { id: true, name: true, balance: true, isLiability: true, type: true },
  })

  const totalAssets      = accounts.filter(a => !a.isLiability).reduce((s, a) => s + a.balance.toNumber(), 0)
  const totalLiabilities = accounts.filter(a =>  a.isLiability).reduce((s, a) => s + a.balance.toNumber(), 0)
  const netWorth         = totalAssets - totalLiabilities

  const today = new Date()
  // UTC-based "today" — matches syncNetWorth's UTC day check in transactions.ts,
  // so a snapshot stamped "today" always lines up with the day a same-day
  // transaction gets bucketed into.
  const date  = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))

  const accountBreakdown = accounts.map(a => ({
    id:          a.id,
    name:        a.name,
    type:        a.type,
    balance:     a.balance.toNumber(),
    isLiability: a.isLiability,
  }))

  await prisma.netWorthSnapshot.upsert({
    where:  { userId_date: { userId, date } },
    create: { userId, date, netWorth, totalAssets, totalLiabilities, accountBreakdown },
    update: { netWorth, totalAssets, totalLiabilities, accountBreakdown },
  })
}

// Public server action — call this from all balance-mutating actions
export async function recordNetWorthSnapshot() {
  const user = await getDbUser()
  await recordNetWorthSnapshotForUser(user.id)
}

// Backfill snapshots from a past date up to today.
// Call this whenever a transaction is created/edited/deleted with a past date.
// On edit, pass min(oldDate, newDate). Capped at 1 year back.
export async function backfillNetWorthSnapshots(fromDate: Date) {
  const user = await getDbUser()

  const now   = new Date()
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))

  // Cap backfill at 1 year to avoid huge upsert batches
  const oneYearAgo = new Date(Date.UTC(now.getUTCFullYear() - 1, now.getUTCMonth(), now.getUTCDate()))
  const from = new Date(Math.max(
    Date.UTC(fromDate.getUTCFullYear(), fromDate.getUTCMonth(), fromDate.getUTCDate()),
    oneYearAgo.getTime(),
  ))

  // All non-deleted, non-archived accounts
  const accounts = await prisma.account.findMany({
    where:  { userId: user.id, deletedAt: null, isArchived: false },
    select: { id: true, name: true, balance: true, isLiability: true, type: true },
  })

  if (accounts.length === 0) return

  // All transactions from `from` onwards for these accounts
  const transactions = await prisma.transaction.findMany({
    where: {
      userId:    user.id,
      deletedAt: null,
      date:      { gte: from },
    },
    select: {
      accountId:      true,
      transferFromId: true,
      transferToId:   true,
      type:           true,
      amount:         true,
      transferFee:    true,
      date:           true,
    },
  })

  // Build delta map: accountId → bucket → net flow
  const deltasByAccount = new Map<string, Map<string, number>>()
  for (const account of accounts) {
    deltasByAccount.set(account.id, new Map())
  }

  for (const tx of transactions) {
    const d      = new Date(tx.date)
    const bucket = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
    const amount = tx.amount.toNumber()
    const fee    = tx.transferFee?.toNumber() ?? 0

    const apply = (accountId: string, delta: number) => {
      const m = deltasByAccount.get(accountId)
      if (!m) return
      m.set(bucket, (m.get(bucket) ?? 0) + delta)
    }

    if (tx.type === "INCOME")  apply(tx.accountId, amount)
    if (tx.type === "EXPENSE") apply(tx.accountId, -amount)
    if (tx.type === "TRANSFER") {
      if (tx.transferFromId) apply(tx.transferFromId, -(amount + fee))
      if (tx.transferToId)   apply(tx.transferToId,    amount)
    }
  }

  // Reconstruct each account's balance backwards from current → from
  // (same technique as getAccountBalanceDailyHistory)
  const balanceAtDay = new Map<string, Map<string, number>>()

  for (const account of accounts) {
    const dayMap  = new Map<string, number>()
    const deltas  = deltasByAccount.get(account.id)!
    let   running = account.balance.toNumber()

    const cursor = new Date(today)
    while (cursor >= from) {
      const bucket = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}-${String(cursor.getUTCDate()).padStart(2, "0")}`
      dayMap.set(bucket, Math.round(running * 100) / 100)
      running -= deltas.get(bucket) ?? 0
      cursor.setUTCDate(cursor.getUTCDate() - 1)
    }

    balanceAtDay.set(account.id, dayMap)
  }

  // Upsert one snapshot per day from → today
  const cursor = new Date(from)
  const upserts: Promise<any>[] = []

  while (cursor <= today) {
    const bucket = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}-${String(cursor.getUTCDate()).padStart(2, "0")}`
    const date   = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth(), cursor.getUTCDate()))

    let totalAssets      = 0
    let totalLiabilities = 0

    const accountBreakdown = accounts.map(a => {
      const bal = balanceAtDay.get(a.id)?.get(bucket) ?? 0
      if (a.isLiability) totalLiabilities += bal
      else               totalAssets      += bal
      return { id: a.id, name: a.name, type: a.type, balance: bal, isLiability: a.isLiability }
    })

    totalAssets      = Math.round(totalAssets      * 100) / 100
    totalLiabilities = Math.round(totalLiabilities * 100) / 100
    const netWorth   = Math.round((totalAssets - totalLiabilities) * 100) / 100

    upserts.push(
      prisma.netWorthSnapshot.upsert({
        where:  { userId_date: { userId: user.id, date } },
        create: { userId: user.id, date, netWorth, totalAssets, totalLiabilities, accountBreakdown },
        update: { netWorth, totalAssets, totalLiabilities, accountBreakdown },
      })
    )

    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  await Promise.all(upserts)
}

export type NetWorthPoint = {
  day:         string
  date:        string
  netWorth:    number | null
  assets:      number | null
  liabilities: number | null
}

export type NetWorthStats = {
  totalAssets:      number
  totalLiabilities: number
  netWorth:         number
}

export type NetWorthResult = {
  points:  NetWorthPoint[]
  stats:   NetWorthStats
  current: NetWorthStats
}

export async function getNetWorthSnapshots(
  range: "1m" | "3m" | "6m" | "1y" = "6m",
): Promise<NetWorthResult> {
  const user = await getDbUser()

  // Stamp today on every fetch — fills gap days where no mutation happened
  await recordNetWorthSnapshotForUser(user.id)

  const months = range === "1m" ? 1 : range === "3m" ? 3 : range === "6m" ? 6 : 12
  const now    = new Date()
  const today  = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))

  // Live current values (source of truth for today's point)
  const accounts = await prisma.account.findMany({
    where:  { userId: user.id, deletedAt: null, isArchived: false },
    select: { balance: true, isLiability: true },
  })

  const currentAssets      = accounts.filter(a => !a.isLiability).reduce((s, a) => s + a.balance.toNumber(), 0)
  const currentLiabilities = accounts.filter(a =>  a.isLiability).reduce((s, a) => s + a.balance.toNumber(), 0)

  const current: NetWorthStats = {
    totalAssets:      Math.round(currentAssets      * 100) / 100,
    totalLiabilities: Math.round(currentLiabilities * 100) / 100,
    netWorth:         Math.round((currentAssets - currentLiabilities) * 100) / 100,
  }

  // Find earliest snapshot ever — clamp range start so chart isn't mostly empty
  const earliest = await prisma.netWorthSnapshot.findFirst({
    where:   { userId: user.id },
    orderBy: { date: "asc" },
    select:  { date: true },
  })

  const rangeStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months + 1, 1))
  const since = earliest
    ? new Date(Math.max(rangeStart.getTime(), earliest.date.getTime()))
    : today

  // Fetch snapshots in window
  const snapshots = await prisma.netWorthSnapshot.findMany({
    where:   { userId: user.id, date: { gte: since } },
    orderBy: { date: "asc" },
    select:  { date: true, netWorth: true, totalAssets: true, totalLiabilities: true },
  })

  const snapshotMap = new Map<string, { netWorth: number; assets: number; liabilities: number }>()
  for (const s of snapshots) {
    const d   = new Date(s.date)
    const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`
    snapshotMap.set(key, {
      netWorth:    Math.round(s.netWorth.toNumber()         * 100) / 100,
      assets:      Math.round(s.totalAssets.toNumber()      * 100) / 100,
      liabilities: Math.round(s.totalLiabilities.toNumber() * 100) / 100,
    })
  }

  // Build points since → today
  const points: NetWorthPoint[] = []
  const cursor = new Date(since)

  while (cursor <= today) {
    const key     = `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, "0")}-${String(cursor.getUTCDate()).padStart(2, "0")}`
    const snap    = snapshotMap.get(key)
    const isToday = cursor.getTime() === today.getTime()

    points.push({
      day:         cursor.toLocaleString("default", { month: "short", day: "numeric", timeZone: "UTC" }),
      date:        new Date(cursor).toISOString(),
      netWorth:    isToday ? current.netWorth         : (snap?.netWorth    ?? null),
      assets:      isToday ? current.totalAssets      : (snap?.assets      ?? null),
      liabilities: isToday ? current.totalLiabilities : (snap?.liabilities ?? null),
    })

    cursor.setUTCDate(cursor.getUTCDate() + 1)
  }

  // Forward-fill nulls (gap days)
  let lastKnown: { netWorth: number; assets: number; liabilities: number } | null = null
  for (const point of points) {
    if (point.netWorth !== null) {
      lastKnown = {
        netWorth:    point.netWorth,
        assets:      point.assets      ?? 0,
        liabilities: point.liabilities ?? 0,
      }
    } else if (lastKnown) {
      point.netWorth    = lastKnown.netWorth
      point.assets      = lastKnown.assets
      point.liabilities = lastKnown.liabilities
    }
  }

  // Trim leading nulls (before first ever snapshot)
  const firstRealIdx = points.findIndex(p => p.netWorth !== null)
  const trimmed      = firstRealIdx === -1 ? [] : points.slice(firstRealIdx)
  const firstReal    = trimmed[0] ?? null

  return {
    points: trimmed,
    current,
    stats: firstReal ? {
      totalAssets:      firstReal.assets      ?? 0,
      totalLiabilities: firstReal.liabilities ?? 0,
      netWorth:         firstReal.netWorth     ?? 0,
    } : current,
  }
}