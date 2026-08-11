"use client"

import { Card, CardContent } from "@/src/components/ui/card"
import { Badge } from "@/src/components/ui/badge"
import { Progress } from "@/src/components/ui/progress"
import { AccountIcon } from "@/src/components/accounts/SharedComponents/AccountIcon"
import { ACCOUNT_TYPE_LABELS, formatCurrency } from "@/src/constants/accounts"
import { cn } from "@/src/lib/utils"
import type { SerializedAccount } from "@/src/types/accounts"

interface AccountOverviewCardProps {
  account: SerializedAccount
}

export function AccountOverviewCard({ account }: AccountOverviewCardProps) {
  const accountColor = account.color ?? "#6b7280"
  const balance = Number(account.balance)

  const isCredit    = account.type === "CREDIT_CARD"
  const isLoan      = account.type === "LOAN"
  const creditLimit = account.creditLimit ?? 0
  const amountOwed  = Math.abs(balance)

  // Credit utilization
  const availableCredit = creditLimit - amountOwed
  const utilization      = creditLimit > 0 ? (amountOwed / creditLimit) * 100 : 0
  const utilizationColor =
    utilization >= 90 ? "text-red-600 dark:text-red-400" :
    utilization >= 60 ? "text-amber-600 dark:text-amber-400" :
    "text-emerald-600 dark:text-emerald-400"
  const utilizationBarColor =
    utilization >= 90 ? "bg-red-500 dark:bg-red-400" :
    utilization >= 60 ? "bg-amber-500 dark:bg-amber-400" :
    "bg-emerald-500 dark:bg-emerald-400"

  // Loan payoff — original loan amount is stored in creditLimit
  const originalLoanAmount = creditLimit
  const remaining          = amountOwed
  const paidOff            = Math.max(originalLoanAmount - remaining, 0)
  const payoffPct          = originalLoanAmount > 0 ? (paidOff / originalLoanAmount) * 100 : 0
  const showLoanProgress   = isLoan && originalLoanAmount > 0

  const showProgressBar = (isCredit && creditLimit > 0) || showLoanProgress

  return (
    <Card
      className="relative overflow-hidden border p-0 gap-0 h-full"
      style={{
        background: `linear-gradient(160deg, ${accountColor}33 0%, ${accountColor}1A 50%, ${accountColor}40 100%)`,
        borderColor: `${accountColor}80`,
      }}
    >
      {/* Glow blobs — too simple to extract */}
      <div
        className="absolute top-0 right-0 w-96 h-40 opacity-50 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at top right, ${accountColor}99 0%, transparent 70%)` }}
      />
      <div
        className="absolute bottom-0 left-0 w-64 h-32 opacity-30 pointer-events-none"
        style={{ background: `radial-gradient(ellipse at bottom left, ${accountColor}77 0%, transparent 70%)` }}
      />

      {/* Status badge — top right */}
      <div className="absolute top-4 right-4 z-20">
        <Badge className={cn(
          "border gap-1.5",
          account.isArchived
            ? "bg-orange-500/15 text-orange-700 border-orange-500/30 dark:bg-orange-500/20 dark:text-orange-400 dark:border-orange-500/30"
            : "bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:bg-emerald-500/20 dark:text-emerald-400 dark:border-emerald-500/30"
        )}>
          <span className={cn(
            "w-1.5 h-1.5 rounded-full",
            account.isArchived ? "bg-orange-600 dark:bg-orange-400" : "bg-emerald-600 dark:bg-emerald-400 animate-pulse"
          )} />
          {account.isArchived ? "Archived" : "Active"}
        </Badge>
      </div>

      <CardContent className="relative p-4 z-10 flex flex-col h-full">
        {/* Identity */}
        <div className="flex items-center gap-3">
          <AccountIcon type={account.type} color={account.color} size="md" />
          <div className="min-w-0 pr-24">
            <div className="flex items-center gap-2">
              <h2 className="truncate text-lg font-bold text-foreground">{account.name}</h2>
              <Badge variant="default" className="text-xs shrink-0">
                {ACCOUNT_TYPE_LABELS[account.type]}
              </Badge>
            </div>
            {account.bankName && account.accountNumber && (
              <p className="text-muted-foreground text-xs font-mono tracking-widest">
                {account.bankName} •••• {account.accountNumber.slice(-4)}
              </p>
            )}
            {account.lastFourDigits && (
              <p className="text-muted-foreground text-xs font-mono tracking-widest">
                •••• •••• •••• {account.lastFourDigits}
              </p>
            )}
            {!account.bankName && !account.lastFourDigits && (
              <p className="text-muted-foreground text-xs font-mono">{ACCOUNT_TYPE_LABELS[account.type]}</p>
            )}
          </div>
        </div>

        {/* Balance — pinned to the bottom of the card instead of floating right under identity */}
        <div className="mt-auto pt-4">
          {isCredit ? (
            <p className="text-muted-foreground text-sm mb-1">Amount Owed</p>
          ) : (
            <p className="text-muted-foreground text-sm mb-1">
              {account.isLiability ? "Balance Owed" : "Current Balance"}
            </p>
          )}
          <p className="text-4xl font-bold tracking-tight text-foreground">
            {formatCurrency(isCredit ? amountOwed : balance)}
          </p>

          {/* Progress bar — full width, credit utilization or loan payoff */}
          {showProgressBar && (
            <div className="mt-4 flex flex-col gap-1.5 w-full">
              {isCredit ? (
                <>
                  <Progress
                    value={Math.min(utilization, 100)}
                    className="h-2 w-full bg-foreground/10"
                    indicatorClassName={utilizationBarColor}
                  />
                  <div className="flex justify-between items-center">
                    <span className={`text-xs font-medium ${utilizationColor}`}>
                      {utilization.toFixed(1)}% used
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatCurrency(availableCredit)} available of {formatCurrency(creditLimit)}
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <Progress
                    value={Math.min(payoffPct, 100)}
                    className="h-2 w-full bg-foreground/10"
                    indicatorClassName="bg-emerald-500 dark:bg-emerald-400"
                  />
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                      {payoffPct.toFixed(1)}% paid off
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {formatCurrency(remaining)} left of {formatCurrency(originalLoanAmount)}
                    </span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}