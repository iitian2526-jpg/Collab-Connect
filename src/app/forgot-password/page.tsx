import React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ForgotPasswordFlow } from "@/components/auth/ForgotPasswordFlow";

export default function ForgotPasswordPage() {
  return (
    <div className="mx-auto max-w-md space-y-4 py-8">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-xs text-[#D4D4D8] hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Sign In
      </Link>
      <ForgotPasswordFlow />
    </div>
  );
}
