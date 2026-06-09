"use client"

import { UserProfile } from "@clerk/nextjs"
import {
  SlidersHorizontal,
  Tags,
  BookOpen,
  Repeat,
  Wand2,
} from "lucide-react"

const clerkAppearance = {
  elements: {
    // ── Outer shell ──────────────────────────────────────────────────────────
    rootBox:  "!w-full !max-w-none",
    cardBox:  "!w-full !max-w-none shadow-none border border-border rounded-lg overflow-hidden",
    card:     "!w-full !max-w-none shadow-none",

    // ── Content area ─────────────────────────────────────────────────────────
    pageScrollBox:          "!w-full !max-w-none",
    page:                   "!w-full !max-w-none",
    profilePage:            "!w-full !max-w-none",
    profileSectionContent:  "!w-full !max-w-none ",
    profileSectionItem:     "!w-full",

    // ── Form elements ────────────────────────────────────────────────────────
    formFieldInput:        "h-8 text-[13px] border-border rounded-md",
    formFieldLabel:        "text-[12px] text-muted-foreground font-normal",
    formButtonPrimary:     "h-7 px-4 text-[13px] bg-primary hover:bg-primary/90 text-primary-foreground rounded-md font-normal shadow-none",
    formButtonReset:       "h-7 px-3 text-[13px] text-muted-foreground hover:text-foreground bg-transparent shadow-none border-0",
    badge:                 "text-[11px] px-1.5 py-0.5 rounded border border-border text-muted-foreground font-normal shadow-none",
    avatarBox:             "rounded-lg",
  },
}

// ─── Custom page content ──────────────────────────────────────────────────────

function CustomPage({ label }: { label: string }) {
  return (
    <div className="flex flex-col gap-4 p-1">
      <p className="text-[13px] text-muted-foreground">{label} settings coming soon.</p>
    </div>
  )
}

const PreferencesIcon = () => <SlidersHorizontal className="size-4" />
const CategoriesIcon  = () => <BookOpen className="size-4" />
const TagsIcon        = () => <Tags className="size-4" />
const RulesIcon       = () => <Wand2 className="size-4" />
const MerchantsIcon   = () => <Repeat className="size-4" />

// ─── Main ─────────────────────────────────────────────────────────────────────

export function SettingsClient() {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-xl font-bold text-primary">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account and preferences</p>
      </div>

      <UserProfile routing="hash" appearance={clerkAppearance}>
        <UserProfile.Page label="account" />
        <UserProfile.Page label="security" />

        <UserProfile.Page label="Preferences" url="preferences" labelIcon={<PreferencesIcon />}>
          <CustomPage label="Preferences" />
        </UserProfile.Page>

        <UserProfile.Page label="Categories" url="categories" labelIcon={<CategoriesIcon />}>
          <CustomPage label="Categories" />
        </UserProfile.Page>

        <UserProfile.Page label="Tags" url="tags" labelIcon={<TagsIcon />}>
          <CustomPage label="Tags" />
        </UserProfile.Page>

        <UserProfile.Page label="Rules" url="rules" labelIcon={<RulesIcon />}>
          <CustomPage label="Rules" />
        </UserProfile.Page>
      </UserProfile>
    </div>
  )
}