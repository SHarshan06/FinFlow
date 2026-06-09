import { Plus, ArrowUpRight, ArrowDownLeft, ArrowLeftRight, LucideIcon } from "lucide-react"

const actions: { label: string; icon: LucideIcon; description: string }[] = [
  { label: "Add",      icon: Plus,           description: "Top up"       },
  { label: "Send",     icon: ArrowUpRight,   description: "Transfer out" },
  { label: "Receive",  icon: ArrowDownLeft,  description: "Get paid"     },
  { label: "Transfer", icon: ArrowLeftRight, description: "Move funds"   },
]

export function WalletActionBar() {
  return (
    <div className="grid grid-cols-4 gap-4">
      {actions.map(({ label, icon: Icon, description }) => (
        <button
          key={label}
          className="group flex flex-row border bg-card items-center justify-center gap-2 rounded-lg px-2 py-2.5 transition-all duration-200 hover:scale-[1.04] active:scale-[0.97]"
        >
          <div className="flex items-center justify-center w-7 h-7 bg-foreground rounded-full transition-all duration-200 group-hover:scale-110">
            <Icon className="w-3.5 h-3.5 text-background" />
          </div>
          <div className="flex flex-col items-start gap-0">
            <span className="text-xs font-semibold text-foreground">{label}</span>
            <span className="text-[10px] text-muted-foreground leading-tight">{description}</span>
          </div>
        </button>
      ))}
    </div>
  )
}