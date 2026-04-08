import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface KPICardProps {
  title: string;
  value: string;
  change: string;
  trend: "up" | "down" | "neutral";
  icon: LucideIcon;
  color: "brand" | "blue" | "slate" | "red";
  onClick?: () => void;
}

const colorMap = {
  brand: { bg: "bg-brand-50",  icon: "text-brand-600", badge: "text-brand-600" },
  blue:  { bg: "bg-blue-50",   icon: "text-blue-600",  badge: "text-blue-600"  },
  slate: { bg: "bg-slate-100", icon: "text-slate-600", badge: "text-slate-500" },
  red:   { bg: "bg-red-50",    icon: "text-red-500",   badge: "text-red-500"   },
};

export function KPICard({ title, value, change, trend, icon: Icon, color, onClick }: KPICardProps) {
  const c = colorMap[color];
  return (
    <div 
      className={cn(
        "bg-white rounded-xl border border-slate-200 p-5 flex flex-col gap-3",
        onClick && "cursor-pointer transition-all hover:border-slate-300 hover:shadow-md active:scale-95"
      )}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs text-slate-500 font-medium">{title}</span>
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center", c.bg)}>
          <Icon size={16} className={c.icon} />
        </div>
      </div>
      <p className="font-sora text-2xl font-semibold text-slate-900">{value}</p>
      <p className={cn("text-xs font-medium", c.badge)}>{change}</p>
    </div>
  );
}
