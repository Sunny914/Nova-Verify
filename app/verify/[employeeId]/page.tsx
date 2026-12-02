import type { Metadata } from "next";
import { VerificationFlow } from "../../../components/verification-flow";

export const metadata: Metadata = { title: "Verify your details" };

export default async function VerifyPage({ params }: { params: Promise<{ employeeId: string }> }) {
  const { employeeId } = await params;
  return <VerificationFlow employeeId={employeeId} />;
}
