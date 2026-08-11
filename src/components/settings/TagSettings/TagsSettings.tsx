"use client"

import { useEffect, useState } from "react"
import { getTags, createTag, updateTag, deleteTag, archiveTag } from "@/src/actions/tags"
import { TagsList } from "./TagsList"
import { TagForm } from "./TagForm"
import { Tag } from "@/generated/prisma/client"

type TagWithoutTimestamps = Omit<Tag, "createdAt" | "updatedAt">

export function TagsSettings() {
  const [tags, setTags] = useState<TagWithoutTimestamps[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getTags()
      .then((data) => {
        setTags(data)
        setLoading(false)
      })
      .catch((err) => {
        console.error("Failed to load tags:", err)
        setLoading(false)
      })
  }, [])

  // ── CRUD ──────────────────────────────────────────────────────────────────

  async function handleAddTag(input: { name: string; color?: string }) {
    const created = await createTag(input)
    setTags((prev) => [...prev, created])
  }

  function handleUpdateTag(id: string, data: { name?: string; color?: string }) {
    setTags((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...data } : t))
    )
    updateTag(id, data).catch((err) => console.error("Failed to update tag:", err))
  }

  async function handleDeleteTag(id: string) {
    setTags((prev) => prev.filter((t) => t.id !== id))
    try {
      await deleteTag(id)
    } catch (err) {
      console.error("Failed to delete tag:", err)
      // Re-fetch on error to sync state
      const fresh = await getTags()
      setTags(fresh)
    }
  }

  async function handleArchiveTag(id: string) {
    setTags((prev) =>
      prev.map((t) => (t.id === id ? { ...t, isArchived: true } : t))
    )
    try {
      await archiveTag(id)
    } catch (err) {
      console.error("Failed to archive tag:", err)
      const fresh = await getTags()
      setTags(fresh)
    }
  }

  if (loading) {
    return <p className="text-[13px] text-muted-foreground p-1">Loading tags…</p>
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-md font-bold text-foreground">Tags</h3>
        <TagForm onAdd={handleAddTag} />
      </div>
      <TagsList
        tags={tags}
        onUpdateTag={handleUpdateTag}
        onDeleteTag={handleDeleteTag}
      />
    </div>
  )
}