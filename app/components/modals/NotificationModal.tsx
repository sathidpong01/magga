"use client";

import { AlertCircle, CheckCircle2 } from "lucide-react";
import {
  Alert,
  MaggaGlassButton,
  Modal,
} from "@/app/components/ui/primitives";

interface NotificationModalProps {
  open: boolean;
  onClose: () => void;
  type: "success" | "error";
  title: string;
  message: string;
  // Legacy props (old format)
  onConfirm?: () => void;
  confirmText?: string;
  // New props (new format)
  primaryAction?: {
    label: string;
    onClick: () => void;
  };
  secondaryAction?: {
    label: string;
    onClick: () => void;
  };
}

export default function NotificationModal({
  open,
  onClose,
  type,
  title,
  message,
  onConfirm,
  confirmText = "OK",
  primaryAction,
  secondaryAction,
}: NotificationModalProps) {
  const hasPrimaryAction = primaryAction || onConfirm;
  const primaryLabel = primaryAction?.label || confirmText;
  const primaryOnClick = primaryAction?.onClick || onConfirm || onClose;

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="sm"
      ariaLabel={title}
      className="rounded-2xl border-white/[0.08] bg-[#24242a] text-[#fafafa]"
    >
      <div className="p-6">
        <div className="mb-4 flex items-center gap-3">
          {type === "success" ? (
            <CheckCircle2 className="h-7 w-7 shrink-0 text-[#10b981]" />
          ) : (
            <AlertCircle className="h-7 w-7 shrink-0 text-[#ef4444]" />
          )}
          <h2 className="text-lg font-semibold text-magga-text">{title}</h2>
        </div>

        <div className="pb-2">
          {type === "error" ? (
            <Alert severity="error" className="rounded-xl">
              {message}
            </Alert>
          ) : (
            <p className="text-base leading-[1.75] text-[#d4d4d4]">{message}</p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap justify-end gap-2">
          {secondaryAction && (
            <MaggaGlassButton
              tone="neutral"
              material="tinted"
              size="md"
              onClick={secondaryAction.onClick}
              className="rounded-xl"
            >
              {secondaryAction.label}
            </MaggaGlassButton>
          )}
          {!hasPrimaryAction && (
            <MaggaGlassButton
              tone="neutral"
              material="tinted"
              size="md"
              onClick={onClose}
              className="rounded-xl"
            >
              Close
            </MaggaGlassButton>
          )}
          {hasPrimaryAction && (
            <MaggaGlassButton
              tone={type === "success" ? "emerald" : "danger"}
              material="tinted"
              size="md"
              onClick={primaryOnClick}
              autoFocus
              className="rounded-xl"
            >
              {primaryLabel}
            </MaggaGlassButton>
          )}
        </div>
      </div>
    </Modal>
  );
}
