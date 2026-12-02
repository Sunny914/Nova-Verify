import type { Metadata } from "next";
import { HrDashboard } from "../../components/hr-dashboard";

export const metadata: Metadata = { title: "HR dashboard" };

export default function HrPage() {
  return <HrDashboard />;
}
