"use server"

import { prisma } from "@/src/lib/prisma"
import { auth } from "@clerk/nextjs/server"
import type {
  RuleConditionField,
  RuleConditionOperator,
  RuleActionType,
} from "@/generated/prisma/client"

// ─────────────────────────────────────────────
// TYPES
// ─────────────────────────────────────────────

export type RuleConditionInput = {
  groupId:   string
  field:     RuleConditionField
  operator:  RuleConditionOperator
  value:     string
  isActive?: boolean
}

export type RuleActionInput = {
  type:        RuleActionType
  value:       string
  categoryId?: string | null
  tagId?:      string | null
  goalId?:     string | null
  isActive?:   boolean
}

export type RuleFormData = {
  name:         string
  priority?:    number
  isActive?:    boolean
  stopOnMatch?: boolean
  conditions:   RuleConditionInput[]
  actions:      RuleActionInput[]
}

export type SerializedRule = {
  id:          string
  name:        string
  priority:    number
  isActive:    boolean
  stopOnMatch: boolean
  createdAt:   string
  updatedAt:   string
  conditions: Array<{
    id:       string
    groupId:  string
    field:    RuleConditionField
    operator: RuleConditionOperator
    value:    string
    isActive: boolean
  }>
  actions: Array<{
    id:           string
    type:         RuleActionType
    value:        string
    displayValue: string
    categoryId:   string | null
    tagId:        string | null
    goalId:       string | null
    isActive:     boolean
  }>
}

// ─────────────────────────────────────────────
// AUTH HELPER
// ─────────────────────────────────────────────

async function getDbUser() {
  const { userId: clerkId } = await auth()
  if (!clerkId) throw new Error("Unauthorized")
  const user = await prisma.user.findUnique({ where: { clerkId } })
  if (!user) throw new Error("User not found")
  return user
}

// Must match the TransactionStatus enum in schema.prisma
const VALID_STATUSES = ["PENDING", "REVIEWED", "FLAGGED", "HIDDEN"] as const

const RULE_INCLUDE = {
  conditions: { orderBy: { groupId: "asc" as const } },
  actions:    { include: { category: true, tag: true, goal: true } },
} as const

// ─────────────────────────────────────────────
// SERIALIZER
// ─────────────────────────────────────────────

function displayValue(a: any): string {
  switch (a.type) {
    case "SET_CATEGORY":      return a.category ? `Categorize as ${a.category.name}` : "Set category"
    case "ADD_TAG":            return a.tag      ? `Tag as ${a.tag.name}`             : "Add tag"
    case "SET_MERCHANT_NAME":  return a.value    ? `Rename to "${a.value}"`           : "Set merchant"
    case "SET_NOTE":           return a.value    ? `Note: "${a.value}"`               : "Set note"
    case "SET_STATUS":         return a.value    ? `Mark as ${a.value.charAt(0) + a.value.slice(1).toLowerCase()}` : "Set status"
    case "LINK_GOAL":          return a.goal     ? `Link to ${a.goal.name}`           : "Link to goal"
    case "HIDE":               return "Hide transaction"
    default:                   return a.type
  }
}

function serializeRule(rule: any): SerializedRule {
  return {
    id:          rule.id,
    name:        rule.name,
    priority:    rule.priority,
    isActive:    rule.isActive,
    stopOnMatch: rule.stopOnMatch,
    createdAt:   rule.createdAt.toISOString(),
    updatedAt:   rule.updatedAt.toISOString(),
    conditions:  rule.conditions.map((c: any) => ({
      id: c.id, groupId: c.groupId, field: c.field, operator: c.operator, value: c.value, isActive: c.isActive,
    })),
    actions: rule.actions.map((a: any) => ({
      id: a.id, type: a.type, value: a.value, displayValue: displayValue(a),
      categoryId: a.categoryId, tagId: a.tagId, goalId: a.goalId, isActive: a.isActive,
    })),
  }
}

// ─────────────────────────────────────────────
// VALIDATION
// ─────────────────────────────────────────────

function validateRulePayload(data: RuleFormData) {
  if (!data.name?.trim())       throw new Error("Rule name is required")
  if (!data.conditions?.length) throw new Error("At least one condition is required")
  if (!data.actions?.length)    throw new Error("At least one action is required")

  for (const c of data.conditions) {
    if (!c.groupId || !c.field || !c.operator) throw new Error("Each condition needs a groupId, field, and operator")
    if (c.value === undefined || c.value === null) throw new Error("Each condition must have a value")
  }

  for (const a of data.actions) {
    if (!a.type) throw new Error("Each action must have a type")
    switch (a.type) {
      case "SET_CATEGORY": if (!a.categoryId) throw new Error("SET_CATEGORY requires a categoryId"); break
      case "ADD_TAG":      if (!a.tagId)      throw new Error("ADD_TAG requires a tagId"); break
      case "LINK_GOAL":    if (!a.goalId)     throw new Error("LINK_GOAL requires a goalId"); break
      case "SET_STATUS":
        if (!VALID_STATUSES.includes(a.value as any)) throw new Error(`Invalid status value: ${a.value}`)
        break
      case "SET_MERCHANT_NAME":
      case "SET_NOTE":
        if (!a.value) throw new Error(`Action of type ${a.type} requires a value`)
        break
      case "HIDE":
        break
    }
  }
}

// Confirms categoryId / tagId / goalId referenced by actions actually belong
// to this user, so a rule can never save a reference it can't legally use.
async function validateActionRefs(actions: RuleActionInput[], userId: string) {
  const categoryIds = [...new Set(actions.filter(a => a.type === "SET_CATEGORY").map(a => a.categoryId!))]
  const tagIds      = [...new Set(actions.filter(a => a.type === "ADD_TAG").map(a => a.tagId!))]
  const goalIds     = [...new Set(actions.filter(a => a.type === "LINK_GOAL").map(a => a.goalId!))]

  const [cats, tags, goals] = await Promise.all([
    categoryIds.length ? prisma.category.findMany({ where: { id: { in: categoryIds }, userId }, select: { id: true } }) : [],
    tagIds.length      ? prisma.tag.findMany({ where: { id: { in: tagIds }, userId }, select: { id: true } })           : [],
    goalIds.length     ? prisma.goal.findMany({ where: { id: { in: goalIds }, userId }, select: { id: true } })         : [],
  ])

  const assertAllFound = (ids: string[], found: { id: string }[], label: string) => {
    const foundSet = new Set(found.map(f => f.id))
    const missing = ids.find(id => !foundSet.has(id))
    if (missing) throw new Error(`${label} not found or access denied`)
  }
  assertAllFound(categoryIds, cats, "Category")
  assertAllFound(tagIds, tags, "Tag")
  assertAllFound(goalIds, goals, "Goal")
}

function buildActionData(a: RuleActionInput) {
  return {
    type:       a.type,
    value:      a.value ?? "",
    categoryId: a.type === "SET_CATEGORY" ? a.categoryId ?? null : null,
    tagId:      a.type === "ADD_TAG"      ? a.tagId ?? null      : null,
    goalId:     a.type === "LINK_GOAL"    ? a.goalId ?? null     : null,
    isActive:   a.isActive ?? true,
  }
}

// ─────────────────────────────────────────────
// GET
// ─────────────────────────────────────────────

export async function getRules(): Promise<SerializedRule[]> {
  const user = await getDbUser()
  const rules = await prisma.rule.findMany({
    where:   { userId: user.id },
    include: RULE_INCLUDE,
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
  })
  return rules.map(serializeRule)
}

// ─────────────────────────────────────────────
// CREATE
// ─────────────────────────────────────────────

export async function createRule(data: RuleFormData): Promise<SerializedRule> {
  validateRulePayload(data)
  const user = await getDbUser()
  await validateActionRefs(data.actions, user.id)

  let priority = data.priority
  if (priority === undefined) {
    const max = await prisma.rule.aggregate({ where: { userId: user.id }, _max: { priority: true } })
    priority = (max._max.priority ?? -1) + 1
  }

  const rule = await prisma.rule.create({
    data: {
      userId:      user.id,
      name:        data.name.trim(),
      priority,
      isActive:    data.isActive ?? true,
      stopOnMatch: data.stopOnMatch ?? false,
      conditions: {
        create: data.conditions.map(c => ({
          groupId: c.groupId, field: c.field, operator: c.operator, value: c.value, isActive: c.isActive ?? true,
        })),
      },
      actions: { create: data.actions.map(buildActionData) },
    },
    include: RULE_INCLUDE,
  })

  return serializeRule(rule)
}

// ─────────────────────────────────────────────
// UPDATE
// ─────────────────────────────────────────────

export async function updateRule(id: string, data: Partial<RuleFormData>): Promise<SerializedRule> {
  const user = await getDbUser()

  const existing = await prisma.rule.findFirst({
    where: { id, userId: user.id },
    include: RULE_INCLUDE,
  })
  if (!existing) throw new Error("Rule not found")

  if (data.conditions !== undefined || data.actions !== undefined) {
    validateRulePayload({
      name:        data.name        ?? existing.name,
      priority:    data.priority    ?? existing.priority,
      isActive:    data.isActive    ?? existing.isActive,
      stopOnMatch: data.stopOnMatch ?? existing.stopOnMatch,
      conditions:  data.conditions  ?? existing.conditions.map(c => ({
        groupId:  c.groupId,
        field:    c.field,
        operator: c.operator,
        value:    c.value,
        isActive: c.isActive,
      })),
      actions: data.actions ?? existing.actions.map(a => ({
        type:       a.type,
        value:      a.value,
        categoryId: a.categoryId,
        tagId:      a.tagId,
        goalId:     a.goalId,
        isActive:   a.isActive,
      })),
    })
  }
  if (data.actions?.length) await validateActionRefs(data.actions, user.id)

  const rule = await prisma.$transaction(async (db) => {
    if (data.conditions !== undefined) {
      await db.ruleCondition.deleteMany({ where: { ruleId: id } })
      if (data.conditions.length) {
        await db.ruleCondition.createMany({
          data: data.conditions.map(c => ({
            ruleId: id, groupId: c.groupId, field: c.field, operator: c.operator, value: c.value, isActive: c.isActive ?? true,
          })),
        })
      }
    }

    if (data.actions !== undefined) {
      await db.ruleAction.deleteMany({ where: { ruleId: id } })
      if (data.actions.length) {
        await db.ruleAction.createMany({
          data: data.actions.map(a => ({ ruleId: id, ...buildActionData(a) })),
        })
      }
    }

    return db.rule.update({
      where: { id },
      data: {
        ...(data.name        !== undefined && { name: data.name.trim() }),
        ...(data.priority    !== undefined && { priority: data.priority }),
        ...(data.isActive    !== undefined && { isActive: data.isActive }),
        ...(data.stopOnMatch !== undefined && { stopOnMatch: data.stopOnMatch }),
      },
      include: RULE_INCLUDE,
    })
  })

  return serializeRule(rule)
}

// ─────────────────────────────────────────────
// DELETE / TOGGLE / REORDER
// ─────────────────────────────────────────────

export async function deleteRule(id: string): Promise<void> {
  const user = await getDbUser()
  const existing = await prisma.rule.findFirst({ where: { id, userId: user.id } })
  if (!existing) throw new Error("Rule not found")
  // Cascade deletes conditions + actions via schema onDelete: Cascade
  await prisma.rule.delete({ where: { id } })
}

export async function toggleRule(id: string): Promise<SerializedRule> {
  const user = await getDbUser()
  const existing = await prisma.rule.findFirst({ where: { id, userId: user.id } })
  if (!existing) throw new Error("Rule not found")
  const rule = await prisma.rule.update({ where: { id }, data: { isActive: !existing.isActive }, include: RULE_INCLUDE })
  return serializeRule(rule)
}

export async function reorderRules(orderedIds: string[]): Promise<void> {
  const user = await getDbUser()
  const rules = await prisma.rule.findMany({ where: { id: { in: orderedIds }, userId: user.id }, select: { id: true } })
  if (rules.length !== orderedIds.length) throw new Error("One or more rules not found")

  await prisma.$transaction(
    orderedIds.map((id, index) => prisma.rule.update({ where: { id }, data: { priority: index } })),
  )
}

// ─────────────────────────────────────────────
// ENGINE
// ─────────────────────────────────────────────

type TransactionLike = {
  id:         string
  userId:     string
  name:       string | null
  amount:     number
  categoryId: string | null
  accountId:  string
}

type RuleEngineResult = {
  ruleId:   string
  ruleName: string
  applied: Partial<{
    categoryId:   string
    merchantName: string
    note:         string
    tagIds:       string[]
    status:       string
    goalId:       string
    hidden:       boolean
  }>
}

function evaluateCondition(
  c: { field: RuleConditionField; operator: RuleConditionOperator; value: string },
  tx: TransactionLike,
): boolean {
  const fieldValue =
    c.field === "MERCHANT_NAME" ? tx.name ?? "" :
    c.field === "AMOUNT"        ? tx.amount :
    c.field === "CATEGORY_ID"   ? tx.categoryId ?? "" :
    tx.accountId

  switch (c.operator) {
    case "CONTAINS":     return String(fieldValue).toLowerCase().includes(c.value.toLowerCase())
    case "EQUALS":       return String(fieldValue).toLowerCase() === c.value.toLowerCase()
    case "GREATER_THAN": return Number(fieldValue) > Number(c.value)
    case "LESS_THAN":    return Number(fieldValue) < Number(c.value)
    default:              return false
  }
}

// Conditions sharing a groupId are OR'd; different groups are AND'd.
function evaluateRule(
  conditions: { groupId: string; field: RuleConditionField; operator: RuleConditionOperator; value: string; isActive: boolean }[],
  tx: TransactionLike,
): boolean {
  const active = conditions.filter(c => c.isActive)
  if (!active.length) return false

  const groups = new Map<string, typeof active>()
  for (const c of active) {
    if (!groups.has(c.groupId)) groups.set(c.groupId, [])
    groups.get(c.groupId)!.push(c)
  }

  for (const group of groups.values()) {
    if (!group.some(c => evaluateCondition(c, tx))) return false
  }
  return true
}

function mapActionsToPatch(
  actions: { type: RuleActionType; value: string; categoryId: string | null; tagId: string | null; goalId: string | null; isActive: boolean }[],
): RuleEngineResult["applied"] {
  const applied: RuleEngineResult["applied"] = {}
  const tagIds: string[] = []

  for (const a of actions.filter(a => a.isActive)) {
    switch (a.type) {
      case "SET_CATEGORY":      if (a.categoryId) applied.categoryId = a.categoryId; break
      case "SET_MERCHANT_NAME": applied.merchantName = a.value; break
      case "SET_NOTE":          applied.note = a.value; break
      case "ADD_TAG":           if (a.tagId) tagIds.push(a.tagId); break
      case "SET_STATUS":        applied.status = a.value; break
      case "LINK_GOAL":         if (a.goalId) applied.goalId = a.goalId; break
      case "HIDE":              applied.hidden = true; applied.status = "HIDDEN"; break
    }
  }
  if (tagIds.length) applied.tagIds = tagIds
  return applied
}

export async function applyRulesToTransaction(tx: TransactionLike, ruleId?: string): Promise<RuleEngineResult[]> {
  const rules = await prisma.rule.findMany({
    where:   { userId: tx.userId, isActive: true, ...(ruleId && { id: ruleId }) },
    include: RULE_INCLUDE,
    orderBy: [{ priority: "asc" }, { createdAt: "asc" }],
  })

  const results: RuleEngineResult[] = []
  for (const rule of rules) {
    if (!evaluateRule(rule.conditions, tx)) continue
    results.push({ ruleId: rule.id, ruleName: rule.name, applied: mapActionsToPatch(rule.actions) })
    if (rule.stopOnMatch) break
  }
  return results
}

function mergeResults(results: RuleEngineResult[]) {
  const merged: Record<string, any> = {}
  const tagIds = new Set<string>()
  for (const { applied } of results) {
    const { tagIds: t, ...scalar } = applied
    Object.assign(merged, scalar)
    t?.forEach(id => tagIds.add(id))
  }
  return { merged, tagIds: [...tagIds] }
}

function buildPatchData(merged: Record<string, any>) {
  return {
    ...(merged.categoryId   && { categoryId: merged.categoryId }),
    ...(merged.merchantName && { name: merged.merchantName }),
    ...(merged.note         && { note: merged.note }),
    ...(merged.status       && { status: merged.status }),
    ...(merged.goalId       && { goalId: merged.goalId }),
  }
}

async function filterValidTagIds(tagIds: string[], userId: string): Promise<string[]> {
  if (!tagIds.length) return []
  const valid = await prisma.tag.findMany({ where: { id: { in: tagIds }, userId, isArchived: false }, select: { id: true } })
  const validSet = new Set(valid.map(t => t.id))
  return tagIds.filter(id => validSet.has(id))
}

// Call this from createTransaction after the row is inserted. Takes the
// prisma tx client so everything stays atomic. Rules are fetched outside the
// interactive transaction to avoid nested-transaction issues.
export async function applyRulesInTransaction(
  db: Parameters<Parameters<typeof prisma.$transaction>[0]>[0],
  tx: TransactionLike,
): Promise<void> {
  const results = await applyRulesToTransaction(tx)
  if (!results.length) return

  const { merged, tagIds } = mergeResults(results)
  const validTagIds = await filterValidTagIds(tagIds, tx.userId)
  const patch = buildPatchData(merged)

  if (Object.keys(patch).length) {
    await db.transaction.update({ where: { id: tx.id }, data: patch })
  }
  if (validTagIds.length) {
    await db.transactionTag.createMany({ data: validTagIds.map(tagId => ({ transactionId: tx.id, tagId })), skipDuplicates: true })
  }
}

// ─────────────────────────────────────────────
// APPLY TO EXISTING (backfill)
// ─────────────────────────────────────────────

export async function applyRulesToExisting(ruleId?: string): Promise<{ processed: number; affected: number }> {
  const user = await getDbUser()

  const transactions = await prisma.transaction.findMany({
    where:  { userId: user.id, deletedAt: null, type: { not: "TRANSFER" } },
    select: { id: true, userId: true, name: true, amount: true, categoryId: true, accountId: true },
  })

  let affected = 0
  for (const raw of transactions) {
    const tx: TransactionLike = { ...raw, amount: raw.amount.toNumber() }
    const results = await applyRulesToTransaction(tx, ruleId)
    if (!results.length) continue

    const { merged, tagIds } = mergeResults(results)
    const validTagIds = await filterValidTagIds(tagIds, user.id)
    const patch = buildPatchData(merged)

    await prisma.$transaction(async (db) => {
      if (Object.keys(patch).length) {
        await db.transaction.update({ where: { id: tx.id }, data: patch })
      }
      if (validTagIds.length) {
        await db.transactionTag.createMany({ data: validTagIds.map(tagId => ({ transactionId: tx.id, tagId })), skipDuplicates: true })
      }
    })
    affected++
  }

  return { processed: transactions.length, affected }
}