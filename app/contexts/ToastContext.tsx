"use client";

import {
  createContext,
  useContext,
  useCallback,
  useEffect,
  useState,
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
  const [toasterReady, setToasterReady] = useState(false);

  useEffect(() => {
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(() => setToasterReady(true), {
        timeout: 1800,
      });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(() => setToasterReady(true), 800);
    return () => window.clearTimeout(timer);
  }, []);

  const showSuccess = useCallback((message: string) => {
    setToasterReady(true);
    toast.success(message, { duration: 4000 });
  }, []);

  const showError = useCallback((message: string) => {
    setToasterReady(true);
    toast.error(message, { duration: 4500 });
  }, []);

  const showInfo = useCallback((message: string) => {
    setToasterReady(true);
    toast.info(message, { duration: 4000 });
  }, []);

  const showWarning = useCallback((message: string) => {
    setToasterReady(true);
    toast.warning(message, { duration: 4500 });
  }, []);

  return (
    <ToastContext.Provider
      value={{ showSuccess, showError, showInfo, showWarning }}
    >
      {children}
      {toasterReady ? (
        <GlassToaster
          side="bottom"
          align="end"
          gather={false}
          offset={16}
          labels={{ less: "ย่อรายการ", clear: "ล้างทั้งหมด" }}
        />
      ) : null}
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
