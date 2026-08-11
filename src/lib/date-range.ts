export type DateRange = "1m" | "3m" | "6m" | "1y" | "all"

export const DATE_RANGES: { value: DateRange; label: string }[] = [
  { value: "1m",  label: "1M"  },
  { value: "3m",  label: "3M"  },
  { value: "6m",  label: "6M"  },
  { value: "1y",  label: "1Y"  },
  { value: "all", label: "All" },
]

// Used for the "vs X" trend copy (balance chart trend pill)
export const DATE_RANGE_TREND_LABEL: Record<DateRange, string> = {
  "1m":  "vs last month",
  "3m":  "vs 3 months ago",
  "6m":  "vs 6 months ago",
  "1y":  "vs last year",
  "all": "all time",
}

// Used for "money in / money out / net change" style period copy
export const DATE_RANGE_PERIOD_LABEL: Record<DateRange, string> = {
  "1m":  "this month",
  "3m":  "past 3 months",
  "6m":  "past 6 months",
  "1y":  "past year",
  "all": "all time",
}

export function getRangeSince(range: DateRange, now: Date = new Date()): Date {
  if (range === "all") return new Date(0)
  const months = range === "1m" ? 1 : range === "3m" ? 3 : range === "6m" ? 6 : 12
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - months + 1, 1, 0, 0, 0, 0))
}