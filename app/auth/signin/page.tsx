"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { isValidCallbackUrl } from "@/lib/auth-client";
import { Spinner } from "@/app/components/ui/primitives";
import AuthModal from "@/app/components/features/auth/AuthModal";

function SignInModal() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = isValidCallbackUrl(searchParams.get("callbackUrl"));
  const notice = searchParams.get("registered")
    ? "สมัครสมาชิกสำเร็จแล้ว กรุณาเข้าสู่ระบบเพื่อดำเนินการต่อ"
    : undefined;
  const [open, setOpen] = useState(true);

  const handleClose = () => {
    setOpen(false);
    router.push("/");
  };

  const handleSuccess = () => {
    router.push(callbackUrl);
    router.refresh();
  };

  return (
    <>
      <div className="min-h-screen bg-[#141416]" />
      <AuthModal
        open={open}
        onClose={handleClose}
        onNavigate={() => setOpen(false)}
        onSuccess={handleSuccess}
        callbackUrl={callbackUrl}
        notice={notice}
      />
    </>
  );
}

export default function SignInPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#141416]">
          <Spinner size={32} />
        </div>
      }
    >
      <SignInModal />
    </Suspense>
  );
}
