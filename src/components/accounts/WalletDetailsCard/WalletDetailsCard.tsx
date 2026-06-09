import { Badge } from "@/src/components/ui/badge"
import { Card, CardHeader, CardTitle } from "@/src/components/ui/card"
import { Separator } from "@/src/components/ui/separator"
import { WALLET_TYPE_LABELS } from "../../../constants/wallets"
import type { SerializedWallet } from "@/src/types/wallets"
import { ScrollArea } from "../../ui/scroll-area"

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"]
  const v = n % 100
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0])
}

interface RowProps {
  label: string
  value: string
  badge?: boolean
  mono?: boolean
}

function Row({ label, value, badge, mono }: RowProps) {
  return (
    <div className="flex justify-between items-center gap-4 pl-1">
      <span className="text-sm text-muted-foreground shrink-0">{label}</span>
      {badge ? (
        <Badge variant="secondary" className="text-xs">{value}</Badge>
      ) : (
        <span className={`text-sm font-medium text-right ${mono ? "font-mono tracking-wider" : ""}`}>
          {value}
        </span>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-semibold text-foreground/80">{title}</p>
      {children}
    </div>
  )
}

interface WalletDetailsCardProps { wallet: SerializedWallet }

export function WalletDetailsCard({ wallet }: WalletDetailsCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Wallet Details</CardTitle>
      </CardHeader>
      <div>
        <ScrollArea className="h-[210px]">
          <div className="flex flex-col gap-4 px-4">
            <Section title="General">
              <Row label="Type"     value={WALLET_TYPE_LABELS[wallet.type]} badge />
              <Row label="Currency" value={wallet.currency}                 badge />
            </Section>

            {wallet.detailType === "BANK" && (
              <>
                <Separator />
                <Section title="Bank Info">
                  {wallet.bankName      && <Row label="Bank"           value={wallet.bankName} />}
                  {wallet.accountType   && <Row label="Account Type"   value={wallet.accountType} badge />}
                  {wallet.accountNumber && <Row label="Account Number" value={wallet.accountNumber} mono />}
                </Section>
              </>
            )}

            {wallet.detailType === "CARD" && (
              <>
                <Separator />
                <Section title="Card Info">
                  {wallet.cardNetwork    && <Row label="Network"     value={wallet.cardNetwork} badge />}
                  {wallet.cardholderName && <Row label="Cardholder"  value={wallet.cardholderName} />}
                  {wallet.lastFourDigits && <Row label="Card Number" value={`•••• •••• •••• ${wallet.lastFourDigits}`} mono />}
                  {wallet.expiryMonth && wallet.expiryYear && (
                    <Row
                      label="Expiry"
                      value={`${String(wallet.expiryMonth).padStart(2, "0")} / ${wallet.expiryYear}`}
                      mono
                    />
                  )}
                  {wallet.creditLimit && (
                    <Row label="Credit Limit" value={`$${Number(wallet.creditLimit).toLocaleString()}`} />
                  )}
                </Section>

                {(wallet.statementDay || wallet.paymentDueDay) && (
                  <>
                    <Separator />
                    <Section title="Billing Cycle">
                      {wallet.statementDay  && <Row label="Statement Day" value={`${ordinal(Number(wallet.statementDay))} of each month`} />}
                      {wallet.paymentDueDay && <Row label="Payment Due"   value={`${ordinal(Number(wallet.paymentDueDay))} of each month`} />}
                    </Section>
                  </>
                )}
              </>
            )}

          </div>
        </ScrollArea>
      </div>
    </Card>
  )
}