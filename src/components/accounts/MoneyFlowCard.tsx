"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card"
import { Badge } from "@/src/components/ui/badge"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/src/components/ui/chart"
import { AreaChart, Area, XAxis } from "recharts"
import { MOCK_MONEY_FLOW } from "../../constants/wallets"
import { Separator } from "../ui/separator"

const chartConfig = {
  income: { label: "Income", color: "#22c55e" },
  expenses: { label: "Expenses", color: "#ef4444" },
}

export function MoneyFlowCard() {
  return (
    <Card>
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Money Flow</CardTitle>
          <Badge variant="outline" className="text-xs">This Month</Badge>
        </div>
      </CardHeader>
      <CardContent>
        {/* Stats */}
        <div className="flex gap-6 mb-4 bg-background py-3 px-4 rounded-lg border border-border justify-between">
          <div className="w-full">
            <p className="text-xs text-muted-foreground text-center">Income</p>
            <p className="text-lg font-bold text-green-500 text-center">$1,800.00</p>
          </div>
          <Separator orientation="vertical" />
          <div className="w-full">
            <p className="text-xs text-muted-foreground text-center">Expenses</p>
            <p className="text-lg font-bold text-red-500 text-center">$920.30</p>
          </div>
          <Separator orientation="vertical" />
          <div className="w-full">
            <p className="text-xs text-muted-foreground text-center">Net</p>
            <p className="text-lg font-bold text-primary text-center">+$879.70</p>
          </div>
        </div>

        {/* Chart */}
        <ChartContainer config={chartConfig} className="h-[130px] w-full">
          <AreaChart data={MOCK_MONEY_FLOW}>
            <defs>
              <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#22c55e" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#22c55e" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="expenseGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#ef4444" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis
              dataKey="month"
              tick={{ fontSize: 10 }}
              tickLine={false}
              axisLine={false}
            />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Area
              type="monotone"
              dataKey="income"
              stroke="#22c55e"
              fill="url(#incomeGrad)"
              strokeWidth={2}
            />
            <Area
              type="monotone"
              dataKey="expenses"
              stroke="#ef4444"
              fill="url(#expenseGrad)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  )
}