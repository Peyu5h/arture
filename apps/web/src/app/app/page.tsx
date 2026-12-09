import type { Metadata } from "next";
import { Dashboard } from "@/dashboard/dashboard";

export const metadata: Metadata = { title: "Home" };

export default function AppHome() {
  return <Dashboard />;
}
