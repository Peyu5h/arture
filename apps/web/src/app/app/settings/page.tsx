import type { Metadata } from "next";
import { Settings } from "@/settings/settings";

export const metadata: Metadata = { title: "Settings" };

export default function SettingsPage() {
  return <Settings />;
}
