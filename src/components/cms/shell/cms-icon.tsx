import {
  Activity,
  ArrowLeftRight,
  ChartLine,
  Clapperboard,
  House,
  LayoutDashboard,
  LifeBuoy,
  Receipt,
  Repeat,
  ScrollText,
  Settings,
  Shield,
  Tags,
  Undo2,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import type { CmsIconName } from "@/lib/cms/navigation";

const icons: Record<CmsIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  content: Clapperboard,
  homepage: House,
  categories: Tags,
  orders: Receipt,
  subscriptions: Repeat,
  plans: Wallet,
  refunds: Undo2,
  reconcile: ArrowLeftRight,
  users: Users,
  support: LifeBuoy,
  reports: ChartLine,
  roles: Shield,
  audit: ScrollText,
  settings: Settings,
  system: Activity,
};

export function CmsIcon({
  name,
  className,
}: {
  name: CmsIconName;
  className?: string;
}) {
  const Icon = icons[name];
  return <Icon className={className} aria-hidden />;
}
