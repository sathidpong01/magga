"use client";

import { useState, useRef, Suspense } from "react";
import {
  signIn,
  signUp,
  syncClientSession,
  isValidCallbackUrl,
} from "@/lib/auth-client";
import { finalizeEmailRegistration } from "@/lib/register-flow";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { Eye, EyeOff } from "lucide-react";
import {
  Alert,
  MaggaGlassButton,
  Spinner,
  maggaInputClass,
  maggaLabelClass,
} from "@/app/components/ui/primitives";
import { GoogleBrandIcon } from "@/app/components/ui/icons";
import { cn } from "@/lib/cn";

function getPasswordStrength(pass: string): number {
  if (!pass) return 0;
  let score = 0;
  if (pass.length >= 8) score++;
  if (/[A-Z]/.test(pass)) score++;
  if (/[a-z]/.test(pass)) score++;
  if (/[0-9]/.test(pass)) score++;
  return score;
}

function getStrengthLabel(score: number): { label: string; color: string } {
  if (score === 0) return { label: "", color: "#404040" };
  if (score <= 2) return { label: "อ่อนแอ", color: "#ef4444" };
  if (score === 3) return { label: "พอใช้ได้", color: "#eab308" };
  return { label: "แข็งแกร่ง", color: "#22c55e" };
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = isValidCallbackUrl(searchParams.get("callbackUrl"));

  const [formData, setFormData] = useState({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof typeof formData, string>>
  >({});
  const formRef = useRef<HTMLFormElement>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const strengthScore = getPasswordStrength(formData.password);
  const { label: strengthLabel, color: strengthColor } =
    getStrengthLabel(strengthScore);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const nextErrors: Partial<Record<keyof typeof formData, string>> = {};
    if (formData.password.length < 8)
      nextErrors.password = "รหัสผ่านต้องมีอย่างน้อย 8 ตัวอักษร";
    if (formData.password !== formData.confirmPassword)
      nextErrors.confirmPassword = "รหัสผ่านไม่ตรงกัน";
    setFieldErrors(nextErrors);
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid) {
      formRef.current
        ?.querySelector<HTMLInputElement>(`input[name="${firstInvalid}"]`)
        ?.focus();
      return;
    }

    setLoading(true);
    try {
      const res = await signUp.email({
        name: formData.username,
        username: formData.username,
        email: formData.email,
        password: formData.password,
      });

      if (res.error) {
        throw new Error(res.error.message || "สมัครสมาชิกไม่สำเร็จ");
      }

      const registrationResult = await finalizeEmailRegistration({
        email: formData.email,
        password: formData.password,
        callbackUrl,
        signInEmail: signIn.email,
        syncSession: syncClientSession,
      });

      router.push(registrationResult.redirectTo);
      if (!registrationResult.manualSignInRequired) {
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "สมัครสมาชิกไม่สำเร็จ");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#141416] px-4 py-8">
      <div className="w-full max-w-[440px] overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#16171a] shadow-[0_24px_60px_rgba(0,0,0,0.75)]">
        {/* Header */}
        <div className="px-8 pt-8 pb-4 text-center">
          <div className="mb-5 flex justify-center">
            <Image
              src="/logo.svg"
              alt="MAGGA"
              width={100}
              height={32}
              style={{ width: "auto", height: "32px" }}
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).style.display = "none";
              }}
            />
          </div>
          <h1 className="mb-1 text-2xl font-bold text-magga-text">
            ยินดีต้อนรับสู่ MAGGA
          </h1>
          <p className="text-sm text-magga-text-secondary">
            สร้างบัญชีใหม่เพื่อเริ่มต้นใช้งาน
          </p>
        </div>

        {/* Form */}
        <div className="px-8 pb-8">
          {error && (
            <Alert severity="error" className="mb-4 rounded-[10px]">
              {error}
            </Alert>
          )}

          <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="register-username" className={maggaLabelClass}>
                ชื่อผู้ใช้
              </label>
              <input
                id="register-username"
                required
                autoComplete="username"
                autoFocus
                name="username"
                aria-invalid={Boolean(fieldErrors.username)}
                value={formData.username}
                onChange={(e) => {
                  setFormData({ ...formData, username: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, username: undefined }));
                }}
                className={cn(
                  maggaInputClass,
                  "min-h-[46px] bg-[#101012]",
                  fieldErrors.username && "border-red-500/70 focus:border-red-500",
                )}
              />
              {fieldErrors.username && (
                <p className="mt-1 text-xs text-red-400">
                  {fieldErrors.username}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="register-email" className={maggaLabelClass}>
                อีเมล
              </label>
              <input
                id="register-email"
                required
                type="email"
                autoComplete="email"
                name="email"
                aria-invalid={Boolean(fieldErrors.email)}
                value={formData.email}
                onChange={(e) => {
                  setFormData({ ...formData, email: e.target.value });
                  setFieldErrors((prev) => ({ ...prev, email: undefined }));
                }}
                className={cn(
                  maggaInputClass,
                  "min-h-[46px] bg-[#101012]",
                  fieldErrors.email && "border-red-500/70 focus:border-red-500",
                )}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-red-400">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="register-password" className={maggaLabelClass}>
                รหัสผ่าน
              </label>
              <div className="relative">
                <input
                  id="register-password"
                  required
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  name="password"
                  aria-invalid={Boolean(fieldErrors.password)}
                  value={formData.password}
                  onChange={(e) => {
                    setFormData({ ...formData, password: e.target.value });
                    setFieldErrors((prev) => ({
                      ...prev,
                      password: undefined,
                    }));
                  }}
                  className={cn(
                    maggaInputClass,
                    "min-h-[46px] bg-[#101012] pr-11",
                    fieldErrors.password && "border-red-500/70 focus:border-red-500",
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                  aria-pressed={showPassword}
                  className="absolute top-1/2 right-2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-magga-text-muted transition hover:bg-white/[0.06] hover:text-magga-text"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.password && (
                <p className="mt-1 text-xs text-red-400">
                  {fieldErrors.password}
                </p>
              )}

              {/* Password Strength Meter */}
              {formData.password && (
                <div className="mt-2">
                  <div className="mb-1 flex gap-1">
                    {[0, 1, 2, 3].map((i) => (
                      <div
                        key={i}
                        className="h-[3px] flex-1 rounded-sm transition-colors duration-300"
                        style={{
                          backgroundColor:
                            strengthScore > i ? strengthColor : "#404040",
                        }}
                      />
                    ))}
                  </div>
                  {strengthLabel && (
                    <span
                      className="text-xs font-medium"
                      style={{ color: strengthColor }}
                    >
                      ความปลอดภัย: {strengthLabel}
                    </span>
                  )}
                </div>
              )}
            </div>

            <div>
              <label
                htmlFor="register-confirm-password"
                className={maggaLabelClass}
              >
                ยืนยันรหัสผ่าน
              </label>
              <div className="relative">
                <input
                  id="register-confirm-password"
                  required
                  type={showConfirm ? "text" : "password"}
                  autoComplete="new-password"
                  name="confirmPassword"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  value={formData.confirmPassword}
                  onChange={(e) => {
                    setFormData({
                      ...formData,
                      confirmPassword: e.target.value,
                    });
                    setFieldErrors((prev) => ({
                      ...prev,
                      confirmPassword: undefined,
                    }));
                  }}
                  className={cn(
                    maggaInputClass,
                    "min-h-[46px] bg-[#101012] pr-11",
                    fieldErrors.confirmPassword &&
                      "border-red-500/70 focus:border-red-500",
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  aria-label={
                    showConfirm ? "ซ่อนรหัสผ่านยืนยัน" : "แสดงรหัสผ่านยืนยัน"
                  }
                  aria-pressed={showConfirm}
                  className="absolute top-1/2 right-2 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-magga-text-muted transition hover:bg-white/[0.06] hover:text-magga-text"
                >
                  {showConfirm ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p className="mt-1 text-xs text-red-400">
                  {fieldErrors.confirmPassword}
                </p>
              )}
            </div>

            <MaggaGlassButton
              type="submit"
              tone="gold"
              material="tinted"
              size="lg"
              disabled={loading}
              className="mt-2 w-full rounded-[10px] font-bold"
            >
              {loading ? (
                <Spinner size={20} className="text-[#141416]" />
              ) : (
                "สมัครสมาชิก"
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
            onClick={() => {
              void signIn.social({
                provider: "google",
                callbackURL: callbackUrl,
              });
            }}
            disabled={loading}
            className="w-full rounded-[10px]"
          >
            {loading ? "กำลังดำเนินการ..." : "ดำเนินการผ่าน Google"}
          </MaggaGlassButton>

          <div className="mt-6 border-t border-white/[0.08] pt-4 text-center">
            <p className="text-sm text-magga-text-secondary">
              มีบัญชีอยู่แล้ว?{" "}
              <Link
                href={`/auth/signin?callbackUrl=${encodeURIComponent(callbackUrl)}`}
                className="font-semibold text-magga-gold-hover no-underline hover:underline"
              >
                เข้าสู่ระบบ
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#141416]">
          <Spinner size={32} />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
