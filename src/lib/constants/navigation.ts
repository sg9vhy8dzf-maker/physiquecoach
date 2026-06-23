import { BarChart3, BookOpenText, Dumbbell, Home, LibraryBig, Salad, Scale, Settings, Sparkles } from "lucide-react";

export const bottomNavigation = [
  { href: "/dashboard", label: "Dashboard", icon: Home },
  { href: "/food", label: "Food", icon: Salad },
  { href: "/progress", label: "Progress", icon: Scale },
  { href: "/training", label: "Training", icon: Dumbbell },
  { href: "/reports", label: "Reports", icon: BarChart3 }
];

export const secondaryNavigation = [
  { href: "/food-library", label: "Food Library", icon: LibraryBig },
  { href: "/weekly-check-in", label: "Weekly Check-In", icon: Sparkles },
  { href: "/science", label: "Science", icon: BookOpenText },
  { href: "/settings", label: "Settings", icon: Settings }
];
