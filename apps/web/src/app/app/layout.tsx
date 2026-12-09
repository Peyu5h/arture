import { TooltipProvider } from "@arture/ui";
import type { ReactNode } from "react";

export default function AppLayout({ children }: { children: ReactNode }) {
  return <TooltipProvider>{children}</TooltipProvider>;
}
