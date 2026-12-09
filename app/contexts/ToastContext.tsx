"use client";

import {
  createContext,
  useContext,
  useCallback,
  type ReactNode,
} from "react";
import dynamic from "next/dynamic";
import { toast } from "@ui-sdk/react/toast";

const GlassToaster = dynamic(
  () => import("@/components/liquid-glass/glass-toast").then((m) => m.GlassToaster),
  { ssr: false }
);

interface ToastContextType {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
  showInfo: (message: string) => void;
  showWarning: (message: string) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const showSuccess = useCallback((message: string) => {
    toast.success(message, { duration: 4000 });
  }, []);

  const showError = useCallback((message: string) => {
    toast.error(message, { duration: 4500 });
  }, []);

  const showInfo = useCallback((message: string) => {
    toast.info(message, { duration: 4000 });
  }, []);

  const showWarning = useCallback((message: string) => {
    toast.warning(message, { duration: 4500 });
  }, []);

  return (
    <ToastContext.Provider
      value={{ showSuccess, showError, showInfo, showWarning }}
    >
      {children}
      <GlassToaster
        side="bottom"
        align="end"
        gather={false}
        offset={16}
        labels={{ less: "ย่อรายการ", clear: "ล้างทั้งหมด" }}
      />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}

export default ToastContext;
