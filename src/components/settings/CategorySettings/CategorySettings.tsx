// src/components/settings/categories/categories-settings.tsx
"use client"

import { useEffect, useState } from "react"
import {
  getCategoriesWithChildren,
  createCategory,
  updateCategory,
  deleteCategory,
  reorderCategories,
} from "@/src/actions/categories" // ← adjust to wherever this file actually lives
import { SECTIONS, sectionOf, type GroupType, type ChildType, type SectionType } from "@/src/types/categories"
import { CategorySection } from "./CategorySection"

export function CategoriesSettings() {
  const [groups, setGroups] = useState<GroupType[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<Set<string>>(new Set())

  useEffect(() => {
    getCategoriesWithChildren().then((data) => {
      setGroups(data)
      setLoading(false)
    })
  }, [])

  function toggleExpanded(id: string) {
    setExpanded((prev) => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }

  // ── Group CRUD ──────────────────────────────────────────────
  async function handleAddGroup(input: { name: string; icon: string; color: string; type: SectionType }) {
    const created = await createCategory({
      name: input.name,
      icon: input.icon,
      color: input.color,
      type: input.type,
    })
    setGroups((prev) => [...prev, { ...created, children: [], _count: { transactions: 0 } }])
  }

  function handleUpdateGroup(id: string, data: Partial<{ name: string; icon: string; color: string }>) {
    setGroups((prev) => prev.map((g) => (g.id === id ? ({ ...g, ...data } as GroupType) : g)))
    updateCategory(id, data as Parameters<typeof updateCategory>[1]).catch((err) =>
      console.error("Failed to update category", err)
    )
  }

  async function handleDeleteGroup(id: string) {
    const group = groups.find((g) => g.id === id)
    setGroups((prev) => {
      const without = prev.filter((g) => g.id !== id)
      if (!group || group.children.length === 0) return without
      const promoted = group.children.map((c) => ({
        ...c,
        parentId: null,
        children: [] as ChildType[],
        _count: { transactions: 0 },
      }))
      return [...without, ...promoted]
    })
    await deleteCategory(id)
  }

  // ── Child CRUD ──────────────────────────────────────────────
  async function handleAddChild(groupId: string, input: { name: string; icon: string; color: string; type: string }) {
    const created = await createCategory({
      name: input.name,
      icon: input.icon,
      color: input.color,
      type: input.type as "INCOME" | "EXPENSE" | "BOTH",
      parentId: groupId,
    })
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, children: [...g.children, created] } : g))
    )
  }

  function handleUpdateChild(groupId: string, childId: string, data: Partial<{ name: string; icon: string; color: string }>) {
    setGroups((prev) =>
      prev.map((g) =>
        g.id === groupId
          ? { ...g, children: g.children.map((c) => (c.id === childId ? { ...c, ...data } : c)) }
          : g
      )
    )
    updateCategory(childId, data).catch((err) => console.error("Failed to update category", err))
  }

  async function handleDeleteChild(groupId: string, childId: string) {
    setGroups((prev) =>
      prev.map((g) => (g.id === groupId ? { ...g, children: g.children.filter((c) => c.id !== childId) } : g))
    )
    await deleteCategory(childId)
  }

  // ── Reordering ──────────────────────────────────────────────
  // Reordering is scoped to one section at a time — dragging within
  // Income never touches Expense's order, and vice versa.
  function handleGroupReorder(type: SectionType, orderedIds: string[]) {
    setGroups((prev) => {
      const byId = new Map(prev.map((g) => [g.id, g]))
      const reordered = orderedIds.map((id) => byId.get(id)!)
      let i = 0
      return prev.map((g) => (sectionOf(g.type) === type ? reordered[i++] : g))
    })
    reorderCategories(orderedIds, null).catch((err) => console.error("Failed to save group order", err))
  }

  function handleChildReorder(groupId: string, orderedIds: string[]) {
    setGroups((prev) =>
      prev.map((g) => {
        if (g.id !== groupId) return g
        const map = new Map(g.children.map((c) => [c.id, c]))
        return { ...g, children: orderedIds.map((id) => map.get(id)!) }
      })
    )
    reorderCategories(orderedIds, groupId).catch((err) => console.error("Failed to save category order", err))
  }

  if (loading) {
    return <p className="text-[13px] text-muted-foreground p-1">Loading categories…</p>
  }

  return (
    <div className="flex flex-col gap-4">
      <h3 className="text-md font-bold text-foreground">Categories</h3>

      {SECTIONS.map((section) => (
        <CategorySection
          key={section.type}
          title={section.title}
          groups={groups.filter((g) => sectionOf(g.type) === section.type)}
          expanded={expanded}
          onToggleExpand={toggleExpanded}
          onReorderGroups={(ids) => handleGroupReorder(section.type, ids)}
          onAddGroup={(input) => handleAddGroup({ ...input, type: section.type })}
          onUpdateGroup={handleUpdateGroup}
          onDeleteGroup={handleDeleteGroup}
          onAddChild={handleAddChild}
          onUpdateChild={handleUpdateChild}
          onDeleteChild={handleDeleteChild}
          onReorderChildren={handleChildReorder}
        />
      ))}
    </div>
  )
}