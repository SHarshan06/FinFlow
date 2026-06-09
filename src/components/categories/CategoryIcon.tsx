import * as Icons from "lucide-react"

type Props = {
  name: string
  className?: string
}

export function CategoryIcon({ name, className }: Props) {
  const Icon = (Icons as any)[name] ?? Icons.Package
  return <Icon className={className} />
}