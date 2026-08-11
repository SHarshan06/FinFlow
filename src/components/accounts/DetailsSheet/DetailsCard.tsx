import { Badge } from "@/src/components/ui/badge"
import { Card, CardContent, CardHeader } from "@/src/components/ui/card"
import { Separator } from "@/src/components/ui/separator"
import { ScrollArea } from "../../ui/scroll-area"
import {
  Building2, Layers, CreditCard, FileText, CalendarClock,
  Clock, RefreshCw, StickyNote, Landmark, Hash,
} from "lucide-react"
import { cn } from "@/src/lib/utils"
import type { SerializedAccount } from "@/src/types/accounts"

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"]
  const v = n % 100
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0])
}

function formatDateTime(date: Date | string) {
  return new Date(date).toLocaleDateString("en-SG", {
    day: "numeric", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  })
}

interface RowProps {
  icon:   React.ElementType
  label:  string
  value:  React.ReactNode
  mono?:  boolean
  muted?: boolean
}

function Row({ icon: Icon, label, value, mono, muted }: RowProps) {
  return (
    <div className="flex items-center gap-2.5 py-1.5">
      <Icon className="w-4 h-4 text-muted-foreground shrink-0" />
      <span className="text-sm text-muted-foreground flex-1">{label}</span>
      {typeof value === "string" ? (
        <span className={cn(
          "text-sm text-right",
          muted ? "text-muted-foreground" : "font-medium text-foreground",
          mono && "font-mono tracking-wider"
        )}>
          {value}
        </span>
      ) : value}
    </div>
  )
}

const SIMPLE_TYPES = new Set(["CASH", "E_WALLET", "INVESTMENT", "OTHER"])

interface AccountDetailsCardProps { account: SerializedAccount }

export function AccountDetailsCard({ account }: AccountDetailsCardProps) {
  const isSimple = SIMPLE_TYPES.has(account.type)

  return (
    <Card className="ring-0 border h-full">
      <CardHeader className="pb-2 border-b">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Account details</p>
          <Badge variant="secondary">
            {account.isArchived ? "Archived" : "Active"}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="flex-1 min-h-0 p-0 pb-1 pl-4">
        <ScrollArea className="h-[190px] pr-4">
          <div className="flex flex-col gap-1">

            {/* Bank */}
            {account.detailType === "BANK" && account.type !== "LOAN" && (
              <>
                {account.bankName      && <Row icon={Building2}   label="Bank"           value={account.bankName} />}
                {account.accountType   && <Row icon={Layers}      label="Account type"   value={<Badge variant="secondary">{account.accountType}</Badge>} />}
                {account.accountNumber && <Row icon={Hash}        label="Account number" value={`•••• ${account.accountNumber.slice(-4)}`} mono />}
              </>
            )}

            {/* Card */}
            {account.detailType === "CARD" && (
              <>
                {account.cardNetwork    && <Row icon={CreditCard} label="Network"      value={<Badge variant="secondary">{account.cardNetwork}</Badge>} />}
                {account.cardholderName && <Row icon={Layers}     label="Cardholder"   value={account.cardholderName} />}
                {account.lastFourDigits && <Row icon={Hash}       label="Card number"  value={`•••• ${account.lastFourDigits}`} mono />}
                {account.expiryMonth && account.expiryYear && (
                  <Row icon={CalendarClock} label="Expiry" value={`${String(account.expiryMonth).padStart(2, "0")} / ${account.expiryYear}`} mono />
                )}
                {account.creditLimit && (
                  <Row icon={Landmark} label="Credit limit" value={`$${Number(account.creditLimit).toLocaleString()}`} />
                )}
                {(account.statementDay || account.paymentDueDay) && (
                  <>
                    <Separator className="my-1.5"/>
                    {account.statementDay  && <Row icon={FileText}     label="Statement day" value={`${ordinal(Number(account.statementDay))} of each month`} />}
                    {account.paymentDueDay && <Row icon={CalendarClock} label="Payment due"  value={`${ordinal(Number(account.paymentDueDay))} of each month`} />}
                  </>
                )}
              </>
            )}

            {/* Loan */}
            {account.type === "LOAN" && (
              <>
                {account.bankName      && <Row icon={Building2} label="Lender"          value={account.bankName} />}
                {account.accountNumber && <Row icon={Hash}      label="Account number"  value={account.accountNumber} mono />}
                {account.creditLimit   && <Row icon={Landmark}  label="Original amount" value={`$${Number(account.creditLimit).toLocaleString()}`} />}
              </>
            )}

            {/* Note */}
            {account.note && (
              <>
                <Separator className="my-1.5"/>
                <div className="flex items-start gap-2.5 px-4 py-1.5">
                  <StickyNote className="w-3.5 h-3.5 text-muted-foreground shrink-0 mt-0.5" />
                  <p className="text-xs text-foreground leading-relaxed">{account.note}</p>
                </div>
              </>
            )}

            {/* Metadata */}
            {!isSimple && (
              <Separator className="my-1.5"/>
            )}
            <Row icon={Clock}     label="Created"      value={formatDateTime(account.createdAt)} muted />
            <Row icon={RefreshCw} label="Last updated" value={formatDateTime(account.updatedAt)} muted />
            {account.isLiability && (
              <Row icon={Layers} label="Classification" value={<Badge variant="outline" className="text-destructive border-red-200 dark:border-red-900">Liability</Badge>} />
            )}

          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}