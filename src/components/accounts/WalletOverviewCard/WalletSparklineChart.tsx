import { Badge } from "@/src/components/ui/badge"
import { Button } from "@/src/components/ui/button"
import { MoreVertical } from "lucide-react"
import {
  DropdownMenu, DropdownMenuContent,
  DropdownMenuItem, DropdownMenuTrigger,
} from "@/src/components/ui/dropdown-menu"
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from "recharts"
import { SerializedWallet } from "@/src/types/wallets"
import { cn } from "@/src/lib/utils"

const sparklineData = [
  { date: "Jun 1",  value: 1800 },
  { date: "Jun 3",  value: 2100 },
  { date: "Jun 5",  value: 1950 },
  { date: "Jun 7",  value: 2300 },
  { date: "Jun 9",  value: 2150 },
  { date: "Jun 10", value: 2050 },
  { date: "Jun 12", value: 2450 },
  { date: "Jun 14", value: 2380 },
  { date: "Jun 16", value: 2500 },
  { date: "Jun 18", value: 2420 },
  { date: "Jun 20", value: 2600 },
]

function CustomDot(props: any) {
  const { cx, cy, index } = props
  if (index !== sparklineData.length - 1) return null
  return (
    <g>
      <circle cx={cx} cy={cy} r={6} fill="white" opacity={0.9} />
      <circle cx={cx} cy={cy} r={12} fill="white" opacity={0.15} />
    </g>
  )
}

interface WalletSparklineChartProps {
  walletId: string
  color: string
  wallet: SerializedWallet
  onEdit: (wallet: SerializedWallet) => void
  onDelete: (walletId: string) => void
  onArchive: (walletId: string) => void
}

export function WalletSparklineChart({ walletId, color, wallet, onEdit, onDelete, onArchive }: WalletSparklineChartProps) {
  return (
    <div className="flex-1 relative min-w-0">
      <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
      <Badge className={wallet.isArchived 
        ? "bg-orange-500/20 text-orange-400 border border-orange-500/30 gap-1.5"
        : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 gap-1.5"
      }>
        <span className={cn(
          "w-1.5 h-1.5 rounded-full",
          wallet.isArchived ? "bg-orange-400" : "bg-emerald-400 animate-pulse"
        )} />
        {wallet.isArchived ? "Archived" : "Active"}
      </Badge>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="text-muted-foreground hover:text-foreground hover:bg-white/10 w-7 h-7"
            >
              <MoreVertical className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit(wallet)}>Edit Wallet</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onArchive(wallet.id)}>Archive Wallet</DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onClick={() => onDelete(wallet.id)}>Delete Wallet</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div className="w-full pt-8">
        <ResponsiveContainer width="100%" height={190}>
          <AreaChart data={sparklineData} margin={{ top: 20, right: 0, left: 10, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-${walletId}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={color} stopOpacity={0.4} />
                <stop offset="100%" stopColor={color} stopOpacity={0} />
              </linearGradient>
              <filter id="glow">
                <feGaussianBlur stdDeviation="3" result="coloredBlur" />
                <feMerge>
                  <feMergeNode in="coloredBlur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <XAxis dataKey="date" hide />
            <YAxis hide domain={["dataMin", "dataMax + 100"]} />
            <Area
              type="monotoneX"
              dataKey="value"
              stroke="white"
              strokeWidth={2}
              fill={`url(#grad-${walletId})`}
              dot={<CustomDot />}
              activeDot={false}
              style={{ filter: "url(#glow)" }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}