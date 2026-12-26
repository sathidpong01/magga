"use client";

import { useState, useEffect } from "react";
import { signIn, syncClientSession } from "@/lib/auth-client";
import { useRouter } from "next/navigation";
import { AtSign, Eye, EyeOff, Lock, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import {
  Alert,
  MaggaGlassButton,
  Modal,
  Spinner,
  maggaInputClass,
} from "@/app/components/ui/primitives";
import { GoogleBrandIcon } from "@/app/components/ui/icons";
import { cn } from "@/lib/cn";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  onNavigate?: () => void;
  callbackUrl?: string;
  notice?: string;
}

export default function AuthModal({
  open,
  onClose,
  onSuccess,
  onNavigate,
  callbackUrl = "/",
  notice,
}: AuthModalProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (open) {
      setError("");
      setUsername("");
      setPassword("");
      setShowPassword(false);
      setLoading(false);
    }
  }, [open]);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = username.includes("@")
        ? await signIn.email({ email: username, password })
        : await (
            signIn as typeof signIn & {
              username: (input: {
                username: string;
                password: string;
              }) => Promise<{ error?: { message?: string } | null }>;
            }
          ).username({ username, password });

      if (result?.error) {
        setError(result.error.message || "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง");
      } else {
        await syncClientSession();
        if (onSuccess) {
          onSuccess();
        } else {
          onClose();
        }
        router.refresh();
      }
    } catch {
      setError("เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setLoading(true);

    try {
      await signIn.social({ provider: "google", callbackURL: callbackUrl });
      onClose();
    } catch {
      setLoading(false);
      setError("ไม่สามารถเชื่อมต่อ Google ได้ กรุณาลองใหม่อีกครั้ง");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      maxWidth="xs"
      ariaLabelledBy="auth-modal-title"
      className="bg-[#16171a] border-white/[0.08] shadow-[0_24px_60px_rgba(0,0,0,0.75)]"
    >
      <div className="relative px-6 pt-6 pb-3 sm:px-8 sm:pt-7 sm:pb-4">
        <button
          type="button"
          onClick={onClose}
          aria-label="ปิดหน้าต่างเข้าสู่ระบบ"
          className="absolute top-3.5 right-3.5 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.02] text-magga-text-secondary transition hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
        >
          <X aria-hidden="true" className="h-4 w-4" />
        </button>

        <div className="pr-12">
          <div className="mb-2.5 flex items-center">
            <Image
              src="/logo.svg"
              alt="MAGGA"
              width={84}
              height={28}
              style={{ width: "auto", height: "28px" }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          </div>

          <h2
            id="auth-modal-title"
            className="mb-1 text-2xl font-bold leading-[1.75] text-magga-text"
          >
            ยินดีต้อนรับกลับ
          </h2>
          <p className="max-w-[320px] text-[0.9rem] leading-[1.75] text-magga-text-secondary">
            เข้าสู่ระบบเพื่อใช้งานโปรไฟล์ ความคิดเห็น และการตั้งค่าของคุณต่อเนื่อง
          </p>
        </div>
      </div>

      <div className="px-6 pb-6 sm:px-8 sm:pb-7">
        {notice && (
          <Alert severity="info" className="mb-4 rounded-[10px]">
            {notice}
          </Alert>
        )}

        {error && (
          <Alert severity="error" className="mb-4 rounded-[10px]">
            {error}
          </Alert>
        )}

        <form onSubmit={handleSignIn}>
          <div className="mb-3.5">
            <label
              id="auth-modal-username-label"
              htmlFor="auth-modal-username"
              className="mb-1.5 block text-[0.82rem] font-medium tracking-[0.01em] text-magga-text-secondary"
            >
              ชื่อผู้ใช้ หรือ อีเมล
            </label>
            <div className="relative">
              <AtSign className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-magga-text-secondary" />
              <input
                id="auth-modal-username"
                required
                aria-labelledby="auth-modal-username-label"
                placeholder="username หรือ you@example.com"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={cn(
                  maggaInputClass,
                  "min-h-[48px] bg-[#101012] pl-10 text-[0.95rem]",
                )}
              />
            </div>
          </div>

          <div>
            <label
              id="auth-modal-password-label"
              htmlFor="auth-modal-password"
              className="mb-1.5 block text-[0.82rem] font-medium tracking-[0.01em] text-magga-text-secondary"
            >
              รหัสผ่าน
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-[18px] w-[18px] -translate-y-1/2 text-magga-text-secondary" />
              <input
                id="auth-modal-password"
                required
                aria-labelledby="auth-modal-password-label"
                placeholder="กรอกรหัสผ่านของคุณ"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={cn(
                  maggaInputClass,
                  "min-h-[48px] bg-[#101012] pl-10 pr-11 text-[0.95rem]",
                )}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                aria-pressed={showPassword}
                className="absolute top-1/2 right-1.5 inline-flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-magga-text-secondary transition hover:bg-white/[0.06] hover:text-magga-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <MaggaGlassButton
            type="submit"
            tone="gold"
            material="tinted"
            size="lg"
            disabled={loading}
            className="mt-5 mb-3 w-full rounded-[10px] font-bold"
          >
            {loading ? (
              <Spinner size={20} className="text-[#141416]" />
            ) : (
              "เข้าสู่ระบบ"
            )}
          </MaggaGlassButton>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-white/[0.08]" />
          <span className="text-xs text-magga-text-secondary">หรือ</span>
          <div className="h-px flex-1 bg-white/[0.08]" />
        </div>

        <MaggaGlassButton
          tone="neutral"
          material="tinted"
          size="lg"
          icon={<GoogleBrandIcon className="h-5 w-5" />}
          iconPosition="start"
          onClick={handleGoogleLogin}
          disabled={loading}
          className="w-full rounded-[10px]"
        >
          {loading ? "กำลังดำเนินการ..." : "ดำเนินการผ่าน Google"}
        </MaggaGlassButton>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-1.5 border-t border-white/[0.08] pt-4 text-[0.9rem]">
          <span className="text-magga-text-secondary">ยังไม่มีบัญชี?</span>
          <Link
            href={`/auth/register?callbackUrl=${encodeURIComponent(callbackUrl)}`}
            onClick={onNavigate}
            className="font-semibold text-magga-gold-hover no-underline hover:underline"
          >
            สมัครสมาชิก
          </Link>
        </div>
      </div>
    </Modal>
  );
}
