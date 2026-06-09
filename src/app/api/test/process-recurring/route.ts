// app/api/test/process-recurring/route.ts
import { processRecurringTransactions } from "@/src/actions/recurring"
import { NextResponse } from "next/server"

export async function GET() {
  const result = await processRecurringTransactions()
  return NextResponse.json(result)
}