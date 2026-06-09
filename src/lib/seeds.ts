// src/lib/seeds.ts

export type CategorySeed = {
  name: string
  icon: string
  color: string
  type: "INCOME" | "EXPENSE" | "BOTH"
  children?: Omit<CategorySeed, "children">[]
}

export const DEFAULT_CATEGORIES: CategorySeed[] = [

  // ── Income ───────────────────────────────────────────────
  {
    name: "Salary & Wages",     icon: "Wallet",         color: "#22c55e", type: "INCOME",
    children: [
      { name: "Full-time",      icon: "Briefcase",      color: "#22c55e", type: "INCOME" },
      { name: "Part-time",      icon: "Clock",          color: "#22c55e", type: "INCOME" },
      { name: "Bonus",          icon: "Star",           color: "#22c55e", type: "INCOME" },
      { name: "Commission",     icon: "TrendingUp",     color: "#22c55e", type: "INCOME" },
    ],
  },
  {
    name: "Freelance",          icon: "Laptop",         color: "#0ea5e9", type: "INCOME",
    children: [
      { name: "Design",         icon: "Pen",            color: "#0ea5e9", type: "INCOME" },
      { name: "Development",    icon: "Code",           color: "#0ea5e9", type: "INCOME" },
      { name: "Consulting",     icon: "MessageSquare",  color: "#0ea5e9", type: "INCOME" },
      { name: "Writing",        icon: "FileText",       color: "#0ea5e9", type: "INCOME" },
    ],
  },
  {
    name: "Business",           icon: "Building2",      color: "#6366f1", type: "INCOME",
    children: [
      { name: "Sales Revenue",  icon: "ShoppingBag",    color: "#6366f1", type: "INCOME" },
      { name: "Service Income", icon: "Wrench",         color: "#6366f1", type: "INCOME" },
    ],
  },
  {
    name: "Investments",        icon: "TrendingUp",     color: "#14b8a6", type: "INCOME",
    children: [
      { name: "Dividends",      icon: "PieChart",       color: "#14b8a6", type: "INCOME" },
      { name: "Capital Gains",  icon: "TrendingUp",     color: "#14b8a6", type: "INCOME" },
      { name: "Interest",       icon: "Percent",        color: "#14b8a6", type: "INCOME" },
      { name: "Crypto",         icon: "Coins",          color: "#14b8a6", type: "INCOME" },
    ],
  },
  {
    name: "Rental Income",      icon: "Home",           color: "#8b5cf6", type: "INCOME",
    children: [
      { name: "Residential",    icon: "Home",           color: "#8b5cf6", type: "INCOME" },
      { name: "Commercial",     icon: "Building2",      color: "#8b5cf6", type: "INCOME" },
    ],
  },
  {
    name: "Gifts & Windfalls",  icon: "Gift",           color: "#ec4899", type: "INCOME",
    children: [
      { name: "Gifts Received", icon: "Gift",           color: "#ec4899", type: "INCOME" },
      { name: "Ang Bao",        icon: "Wallet",         color: "#ec4899", type: "INCOME" },
      { name: "Lottery",        icon: "Ticket",         color: "#ec4899", type: "INCOME" },
    ],
  },
  {
    name: "Refunds & Cashback", icon: "RotateCcw",      color: "#06b6d4", type: "INCOME",
    children: [
      { name: "Refunds",        icon: "RotateCcw",      color: "#06b6d4", type: "INCOME" },
      { name: "Cashback",       icon: "BadgePercent",   color: "#06b6d4", type: "INCOME" },
      { name: "Rewards",        icon: "Star",           color: "#06b6d4", type: "INCOME" },
    ],
  },
  { name: "Other Income",       icon: "PlusCircle",     color: "#64748b", type: "INCOME" },

  // ── Expenses ─────────────────────────────────────────────
  {
    name: "Food & Dining",      icon: "UtensilsCrossed", color: "#f97316", type: "EXPENSE",
    children: [
      { name: "Hawker & Kopitiam", icon: "UtensilsCrossed", color: "#f97316", type: "EXPENSE" },
      { name: "Restaurants",    icon: "Utensils",       color: "#f97316", type: "EXPENSE" },
      { name: "Cafes",          icon: "Coffee",         color: "#f97316", type: "EXPENSE" },
      { name: "Fast Food",      icon: "Sandwich",       color: "#f97316", type: "EXPENSE" },
      { name: "Delivery",       icon: "Bike",           color: "#f97316", type: "EXPENSE" },
      { name: "Drinks",         icon: "CupSoda",            color: "#f97316", type: "EXPENSE" },
    ],
  },
  {
    name: "Groceries",          icon: "ShoppingCart",   color: "#84cc16", type: "EXPENSE",
    children: [
      { name: "Supermarket",    icon: "Store",          color: "#84cc16", type: "EXPENSE" },
      { name: "Wet Market",     icon: "ShoppingBasket", color: "#84cc16", type: "EXPENSE" },
      { name: "Online Grocery", icon: "ShoppingCart",   color: "#84cc16", type: "EXPENSE" },
    ],
  },
  {
    name: "Transport",          icon: "Car",            color: "#0ea5e9", type: "EXPENSE",
    children: [
      { name: "MRT & Bus",      icon: "Train",          color: "#0ea5e9", type: "EXPENSE" },
      { name: "Taxi & Grab",    icon: "Car",            color: "#0ea5e9", type: "EXPENSE" },
      { name: "Petrol",         icon: "Fuel",           color: "#0ea5e9", type: "EXPENSE" },
      { name: "Parking",        icon: "ParkingSquare",  color: "#0ea5e9", type: "EXPENSE" },
      { name: "Car Maintenance", icon: "Wrench",        color: "#0ea5e9", type: "EXPENSE" },
      { name: "ERP & Tolls",    icon: "Navigation",     color: "#0ea5e9", type: "EXPENSE" },
    ],
  },
  {
    name: "Shopping",           icon: "ShoppingBag",    color: "#ec4899", type: "EXPENSE",
    children: [
      { name: "Clothing",       icon: "Shirt",          color: "#ec4899", type: "EXPENSE" },
      { name: "Electronics",    icon: "Laptop",         color: "#ec4899", type: "EXPENSE" },
      { name: "Online Shopping", icon: "Package",       color: "#ec4899", type: "EXPENSE" },
      { name: "Accessories",    icon: "Watch",          color: "#ec4899", type: "EXPENSE" },
    ],
  },
  {
    name: "Entertainment",      icon: "Clapperboard",   color: "#a855f7", type: "EXPENSE",
    children: [
      { name: "Movies",         icon: "Clapperboard",   color: "#a855f7", type: "EXPENSE" },
      { name: "Games",          icon: "Gamepad2",       color: "#a855f7", type: "EXPENSE" },
      { name: "Concerts",       icon: "Music",          color: "#a855f7", type: "EXPENSE" },
      { name: "Sports Events",  icon: "Trophy",         color: "#a855f7", type: "EXPENSE" },
      { name: "Hobbies",        icon: "Palette",        color: "#a855f7", type: "EXPENSE" },
    ],
  },
  {
    name: "Subscriptions",      icon: "Repeat",         color: "#6366f1", type: "EXPENSE",
    children: [
      { name: "Streaming",      icon: "Tv",             color: "#6366f1", type: "EXPENSE" },
      { name: "Music",          icon: "Music",          color: "#6366f1", type: "EXPENSE" },
      { name: "Software & Apps", icon: "AppWindow",     color: "#6366f1", type: "EXPENSE" },
      { name: "News & Magazines", icon: "Newspaper",    color: "#6366f1", type: "EXPENSE" },
      { name: "Cloud Storage",  icon: "Cloud",          color: "#6366f1", type: "EXPENSE" },
    ],
  },
  {
    name: "Bills & Utilities",  icon: "Receipt",        color: "#f59e0b", type: "EXPENSE",
    children: [
      { name: "Electricity",    icon: "Zap",            color: "#f59e0b", type: "EXPENSE" },
      { name: "Water",          icon: "Droplets",       color: "#f59e0b", type: "EXPENSE" },
      { name: "Internet",       icon: "Wifi",           color: "#f59e0b", type: "EXPENSE" },
      { name: "Phone Bill",     icon: "Phone",          color: "#f59e0b", type: "EXPENSE" },
      { name: "Gas",            icon: "Flame",          color: "#f59e0b", type: "EXPENSE" },
    ],
  },
  {
    name: "Rent & Housing",     icon: "Home",           color: "#ef4444", type: "EXPENSE",
    children: [
      { name: "Rent",           icon: "Home",           color: "#ef4444", type: "EXPENSE" },
      { name: "Mortgage",       icon: "Building",       color: "#ef4444", type: "EXPENSE" },
      { name: "Condo Fees",     icon: "Building2",      color: "#ef4444", type: "EXPENSE" },
      { name: "Home Maintenance", icon: "Wrench",       color: "#ef4444", type: "EXPENSE" },
      { name: "Furnishings",    icon: "Sofa",           color: "#ef4444", type: "EXPENSE" },
    ],
  },
  {
    name: "Insurance",          icon: "ShieldCheck",    color: "#64748b", type: "EXPENSE",
    children: [
      { name: "Life Insurance", icon: "ShieldCheck",    color: "#64748b", type: "EXPENSE" },
      { name: "Health Insurance", icon: "HeartPulse",   color: "#64748b", type: "EXPENSE" },
      { name: "Car Insurance",  icon: "Car",            color: "#64748b", type: "EXPENSE" },
      { name: "Home Insurance", icon: "Home",           color: "#64748b", type: "EXPENSE" },
      { name: "Travel Insurance", icon: "Plane",        color: "#64748b", type: "EXPENSE" },
    ],
  },
  {
    name: "Healthcare",         icon: "HeartPulse",     color: "#e11d48", type: "EXPENSE",
    children: [
      { name: "Doctor",         icon: "Stethoscope",    color: "#e11d48", type: "EXPENSE" },
      { name: "Dentist",        icon: "Smile",          color: "#e11d48", type: "EXPENSE" },
      { name: "Pharmacy",       icon: "Pill",           color: "#e11d48", type: "EXPENSE" },
      { name: "Hospital",       icon: "Hospital",       color: "#e11d48", type: "EXPENSE" },
      { name: "Supplements",    icon: "Leaf",           color: "#e11d48", type: "EXPENSE" },
    ],
  },
  {
    name: "Fitness",            icon: "Dumbbell",       color: "#22c55e", type: "EXPENSE",
    children: [
      { name: "Gym",            icon: "Dumbbell",       color: "#22c55e", type: "EXPENSE" },
      { name: "Sports",         icon: "Trophy",         color: "#22c55e", type: "EXPENSE" },
      { name: "Classes",        icon: "Users",          color: "#22c55e", type: "EXPENSE" },
    ],
  },
  {
    name: "Education",          icon: "GraduationCap",  color: "#8b5cf6", type: "EXPENSE",
    children: [
      { name: "Tuition",        icon: "GraduationCap",  color: "#8b5cf6", type: "EXPENSE" },
      { name: "Courses",        icon: "BookOpen",       color: "#8b5cf6", type: "EXPENSE" },
      { name: "Books",          icon: "Book",           color: "#8b5cf6", type: "EXPENSE" },
      { name: "School Fees",    icon: "School",         color: "#8b5cf6", type: "EXPENSE" },
    ],
  },
  {
    name: "Travel",             icon: "Plane",          color: "#06b6d4", type: "EXPENSE",
    children: [
      { name: "Flights",        icon: "Plane",          color: "#06b6d4", type: "EXPENSE" },
      { name: "Hotels",         icon: "BedDouble",      color: "#06b6d4", type: "EXPENSE" },
      { name: "Activities",     icon: "Map",            color: "#06b6d4", type: "EXPENSE" },
      { name: "Travel Food",    icon: "UtensilsCrossed", color: "#06b6d4", type: "EXPENSE" },
      { name: "Travel Shopping", icon: "ShoppingBag",   color: "#06b6d4", type: "EXPENSE" },
    ],
  },
  {
    name: "Personal Care",      icon: "Sparkles",       color: "#ec4899", type: "EXPENSE",
    children: [
      { name: "Haircut",        icon: "Scissors",       color: "#ec4899", type: "EXPENSE" },
      { name: "Skincare",       icon: "Sparkles",       color: "#ec4899", type: "EXPENSE" },
      { name: "Salon & Spa",    icon: "Flower2",        color: "#ec4899", type: "EXPENSE" },
    ],
  },
  {
    name: "Family & Kids",      icon: "Users",          color: "#f97316", type: "EXPENSE",
    children: [
      { name: "Childcare",      icon: "Baby",           color: "#f97316", type: "EXPENSE" },
      { name: "Kids Education", icon: "GraduationCap",  color: "#f97316", type: "EXPENSE" },
      { name: "Kids Activities", icon: "Gamepad2",      color: "#f97316", type: "EXPENSE" },
      { name: "Allowance",      icon: "Wallet",         color: "#f97316", type: "EXPENSE" },
      { name: "Parents",        icon: "Heart",          color: "#f97316", type: "EXPENSE" },
    ],
  },
  {
    name: "Gifts & Donations",  icon: "Gift",           color: "#f59e0b", type: "EXPENSE",
    children: [
      { name: "Gifts Given",    icon: "Gift",           color: "#f59e0b", type: "EXPENSE" },
      { name: "Donations",      icon: "Heart",          color: "#f59e0b", type: "EXPENSE" },
      { name: "Ang Bao Given",  icon: "Wallet",         color: "#f59e0b", type: "EXPENSE" },
    ],
  },
  {
    name: "Pets",               icon: "PawPrint",       color: "#10b981", type: "EXPENSE",
    children: [
      { name: "Pet Food",       icon: "ShoppingCart",   color: "#10b981", type: "EXPENSE" },
      { name: "Vet",            icon: "Stethoscope",    color: "#10b981", type: "EXPENSE" },
      { name: "Grooming",       icon: "Scissors",       color: "#10b981", type: "EXPENSE" },
    ],
  },
  {
    name: "Taxes & Fees",       icon: "Landmark",       color: "#ef4444", type: "EXPENSE",
    children: [
      { name: "Income Tax",     icon: "Landmark",       color: "#ef4444", type: "EXPENSE" },
      { name: "GST",            icon: "Receipt",        color: "#ef4444", type: "EXPENSE" },
      { name: "Bank Fees",      icon: "CreditCard",     color: "#ef4444", type: "EXPENSE" },
      { name: "Late Fees",      icon: "AlertCircle",    color: "#ef4444", type: "EXPENSE" },
    ],
  },
  {
    name: "Debt Repayment",     icon: "CreditCard",     color: "#e11d48", type: "EXPENSE",
    children: [
      { name: "Credit Card",    icon: "CreditCard",     color: "#e11d48", type: "EXPENSE" },
      { name: "Personal Loan",  icon: "Banknote",       color: "#e11d48", type: "EXPENSE" },
      { name: "Student Loan",   icon: "GraduationCap",  color: "#e11d48", type: "EXPENSE" },
      { name: "Car Loan",       icon: "Car",            color: "#e11d48", type: "EXPENSE" },
    ],
  },
  {
    name: "Savings & Investments", icon: "PiggyBank",   color: "#22c55e", type: "EXPENSE",
    children: [
      { name: "Emergency Fund", icon: "ShieldCheck",    color: "#22c55e", type: "EXPENSE" },
      { name: "CPF Top-up",     icon: "PiggyBank",      color: "#22c55e", type: "EXPENSE" },
      { name: "Stocks & ETFs",  icon: "TrendingUp",     color: "#22c55e", type: "EXPENSE" },
      { name: "Crypto",         icon: "Coins",          color: "#22c55e", type: "EXPENSE" },
    ],
  },
  {
    name: "Work Expenses",      icon: "Briefcase",      color: "#6366f1", type: "EXPENSE",
    children: [
      { name: "Office Supplies", icon: "PenLine",       color: "#6366f1", type: "EXPENSE" },
      { name: "Work Meals",     icon: "UtensilsCrossed", color: "#6366f1", type: "EXPENSE" },
      { name: "Professional Dev", icon: "BookOpen",     color: "#6366f1", type: "EXPENSE" },
    ],
  },
  { name: "Miscellaneous",      icon: "MoreHorizontal", color: "#64748b", type: "EXPENSE" },
  { name: "Transfer",           icon: "ArrowLeftRight", color: "#64748b", type: "EXPENSE" },
]