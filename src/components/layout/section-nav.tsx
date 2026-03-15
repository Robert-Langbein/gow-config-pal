import Link from "next/link";
import { LayoutGrid, Users, ShieldCheck, Cpu, Code2, Search } from "lucide-react";

const NAV_ITEMS = [
  { id: "overview", label: "Overview", icon: LayoutGrid, href: "/" },
  { id: "profiles", label: "Identity & Apps", icon: Users, href: "/profiles" },
  { id: "paired-clients", label: "Security & Devices", icon: ShieldCheck, href: "/paired-clients" },
  { id: "runtime", label: "Environment", icon: Cpu, href: "/runtime" },
  { id: "advanced", label: "Raw Logic", icon: Code2, href: "/advanced" },
  { id: "diff", label: "Review", icon: Search, href: "/diff" }
];

export function SectionNav({
  currentPath
}: Readonly<{
  currentPath: string;
}>) {
  return (
    <nav className="flex items-center gap-1.5 p-1 bg-secondary/50 rounded-2xl border border-border w-fit shadow-sm">
      {NAV_ITEMS.map((item) => {
        const isActive = currentPath === item.href || (item.id !== "overview" && currentPath.startsWith(item.href));
        const Icon = item.icon;

        return (
          <Link
            key={item.id}
            href={item.href}
            className={`
              flex items-center gap-2 px-4 py-2.5 rounded-xl whitespace-nowrap transition-all duration-300
              ${isActive 
                ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20 scale-[1.02]" 
                : "text-muted-foreground hover:text-foreground hover:bg-black/5"}
            `}
          >
            <Icon size={16} className={isActive ? "text-primary-foreground" : "text-muted-foreground/60"} />
            <span className="text-[10px] font-black uppercase tracking-widest">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
