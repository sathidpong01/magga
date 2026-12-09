"use client";

import { MaggaGlassButton, Modal } from "@/app/components/ui/primitives";

type BanNoticeModalProps = {
  open: boolean;
  onClose: () => void;
  message?: string;
  redirectToHome?: boolean;
};

export default function BanNoticeModal({
  open,
  onClose,
  message = "บัญชีของคุณถูกระงับการใช้งาน",
  redirectToHome = false,
}: BanNoticeModalProps) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="xs"
      ariaLabel="ระงับการใช้งาน"
      className="min-w-[320px] rounded-xl border-[#333] bg-[#0f0f0f] text-[#fafafa] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]"
    >
      <div className="px-6 pt-6 pb-5 text-center">
        <h2 className="mb-3 text-xl font-bold text-[#ef4444]">
          ระงับการใช้งาน
        </h2>
        <p className="mb-6 text-[0.95rem] text-[#a3a3a3]">{message}</p>
        <div className="flex justify-center">
          <MaggaGlassButton
            tone="danger"
            material="tinted"
            size="md"
            onClick={onClose}
            className="rounded-lg px-8 font-semibold"
          >
            {redirectToHome ? "กลับไปหน้าแรก" : "ตกลง"}
          </MaggaGlassButton>
        </div>
      </div>
    </Modal>
  );
}
