// import { ArrowUpRight, ArrowDownRight } from "lucide-react"
// import { Card, CardContent, CardHeader, CardTitle } from "@/src/components/ui/card"
// import { Button } from "@/src/components/ui/button"
// import { Separator } from "@/src/components/ui/separator"
// import { formatCurrency, MOCK_TRANSACTIONS } from "../../constants/wallets"

// export function RecentTransactions() {
//   return (
//     <Card>
//       <CardHeader className="pb-2">
//         <div className="flex items-center justify-between">
//           <CardTitle className="text-base">Recent Transactions</CardTitle>
//           <Button variant="link" size="sm" className="text-primary p-0 h-auto">
//             View All
//           </Button>
//         </div>
//       </CardHeader>
//       <CardContent className="px-0 pb-0">
//         <div className="flex flex-col">
//           {MOCK_TRANSACTIONS.map((tx, i) => (
//             <div key={tx.id}>
//               <div className="flex items-center gap-4 px-6 py-3 hover:bg-muted/40 transition-colors">
//                 <div
//                   className={`flex items-center justify-center w-9 h-9 rounded-full ${
//                     tx.type === "INCOME" ? "bg-green-100" : "bg-red-100"
//                   }`}
//                 >
//                   {tx.type === "INCOME" ? (
//                     <ArrowDownRight className="w-4 h-4 text-green-600" />
//                   ) : (
//                     <ArrowUpRight className="w-4 h-4 text-red-500" />
//                   )}
//                 </div>
//                 <div className="flex-1 min-w-0">
//                   <p className="text-sm font-medium truncate">{tx.name}</p>
//                   <p className="text-xs text-muted-foreground">{tx.date}</p>
//                 </div>
//                 <span
//                   className={`text-sm font-semibold ${
//                     tx.amount > 0 ? "text-green-500" : "text-red-500"
//                   }`}
//                 >
//                   {tx.amount > 0 ? "+" : ""}
//                   {formatCurrency(tx.amount)}
//                 </span>
//               </div>
//               {i < MOCK_TRANSACTIONS.length - 1 && <Separator />}
//             </div>
//           ))}
//         </div>
//       </CardContent>
//     </Card>
//   )
// }