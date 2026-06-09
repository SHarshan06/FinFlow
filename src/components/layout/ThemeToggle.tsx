// src/components/layout/ThemeToggle.tsx
"use client"

import { Moon, Sun } from "lucide-react"
import { Button } from "@/src/components/ui/button"
import { useEffect, useState } from "react"

export function ThemeToggle() {
  const [isDark, setIsDark] = useState(false)

	useEffect(() => {
		const saved = localStorage.getItem("theme") ?? "light"
		const dark = saved === "dark"
		document.documentElement.classList.toggle("dark", dark)
		setIsDark(dark)
	}, [])

	const toggle = () => {
		const isDarkNow = document.documentElement.classList.toggle("dark")
		setIsDark(isDarkNow)
		localStorage.setItem("theme", isDarkNow ? "dark" : "light")
	}

  return (
    <Button variant="ghost" size="icon" onClick={toggle}>
      {isDark ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
    </Button>
  )
}