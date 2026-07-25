"use client";

import { Suspense } from "react";
import SignUp from "@/components/auth/SignUp";

export default function RegisterPage() {
  return (
    <Suspense>
      <SignUp />
    </Suspense>
  );
}
