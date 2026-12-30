import type { ComponentProps } from "react";
import { CommandItems } from "@/components/command-items";
import { type Ctx, command } from "./commands";

export const MenuItems = (props: Omit<ComponentProps<typeof CommandItems<Ctx>>, "find">) => (
  <CommandItems {...props} find={command} />
);
