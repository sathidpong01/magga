"use client";

import React, { useState, useEffect, useRef } from "react";
import { useBlockedItems } from "./useBlockedItems";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownToLine,
  Ban,
  ChevronDown,
  ChevronRight,
  Eye,
  EyeOff,
  Home,
  Link2,
  Lock,
  Mail,
  MessageSquare,
  PanelRight,
  Tag,
  User,
} from "lucide-react";
import {
  Alert,
  Avatar,
  Chip,
  MaggaGlassButton,
  Modal,
  Spinner,
  maggaGhostBtnClass,
  maggaInputClass,
  maggaLabelClass,
} from "@/app/components/ui/primitives";
import { GoogleBrandIcon } from "@/app/components/ui/icons";
import { cn } from "@/lib/cn";
import { linkSocial, syncClientSession } from "@/lib/auth-client";
import { validatePassword } from "@/lib/password-validation";
import { useToast } from "@/app/contexts/ToastContext";

interface UserData {
  name: string | null;
  username: string | null;
  email: string | null;
  image: string | null;
  commentPreference: string | null;
}

interface Props {
  user: UserData;
  hasPassword: boolean;
  blockedUserCount: number;
  blockedTagCount: number;
  linkedProviders: string[];
}

function RowIcon({ icon }: { icon: React.ReactNode }) {
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-400/10 text-magga-gold">
      {icon}
    </div>
  );
}

function SectionHeading({ title }: { title: string }) {
  return (
    <h2 className="mt-7 mb-2.5 block px-1 text-xs font-bold tracking-[0.8px] text-magga-text-secondary uppercase">
      {title}
    </h2>
  );
}

function SettingsAccordion({
  id,
  expanded,
  onToggle,
  icon,
  label,
  summary,
  badge,
  children,
}: {
  id: string;
  expanded: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  label: string;
  summary: React.ReactNode;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "mb-2.5 overflow-hidden rounded-xl border bg-[#1e1e22] transition-colors",
        expanded ? "border-amber-400/30" : "border-white/[0.08]",
      )}
    >
      <button
        type="button"
        id={`settings-accordion-btn-${id}`}
        aria-expanded={expanded}
        aria-controls={`settings-accordion-panel-${id}`}
        onClick={onToggle}
        className="flex min-h-[68px] w-full cursor-pointer items-center gap-4 px-5 py-3 text-left transition hover:bg-white/[0.02]"
      >
        <RowIcon icon={icon} />
        <div className="min-w-0 flex-1">
          <span className="block text-xs font-semibold leading-[1.75] text-magga-gold">
            {label}
          </span>
          <div className="flex items-center gap-2">
            <span className="text-base font-medium text-magga-text">
              {summary}
            </span>
            {badge}
          </div>
        </div>
        <ChevronDown
          className={cn(
            "h-5 w-5 shrink-0 text-magga-text-secondary transition-transform duration-200",
            expanded && "rotate-180",
          )}
        />
      </button>
      {expanded && (
        <div
          id={`settings-accordion-panel-${id}`}
          role="region"
          aria-labelledby={`settings-accordion-btn-${id}`}
          className="px-5 pt-1 pb-5"
        >
          {children}
        </div>
      )}
    </div>
  );
}

export default function AccountSettings({
  user,
  hasPassword,
  blockedUserCount,
  blockedTagCount,
  linkedProviders,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showSuccess, showError } = useToast();
  const [expanded, setExpanded] = useState<string | false>(false);
  const [liveBlockedUserCount, setLiveBlockedUserCount] =
    useState(blockedUserCount);
  const [liveBlockedTagCount, setLiveBlockedTagCount] =
    useState(blockedTagCount);
  const [linkedProviderState] = useState(linkedProviders);
  const initialCommentPrefs = (): Set<string> => {
    const raw = user.commentPreference || "sidebar";
    return new Set(
      raw === "none" ? [] : raw === "both" ? ["sidebar", "bottom"] : [raw],
    );
  };
  const [commentPrefs, setCommentPrefs] =
    useState<Set<string>>(initialCommentPrefs);
  const [commentPrefSaving, setCommentPrefSaving] = useState(false);
  const confirmedCommentPrefs = useRef(new Set(initialCommentPrefs()));
  const commentPrefPending = useRef(false);
  const [formData, setFormData] = useState({
    name: user.name || "",
    username: user.username || "",
    email: user.email || "",
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{
    panel: string;
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [openEmailConfirm, setOpenEmailConfirm] = useState(false);

  useEffect(() => {
    const section = searchParams.get("section");
    if (section) {
      setExpanded(section);
    }
  }, [searchParams]);

  const syncAfterAccountChange = async (panel: string, text: string) => {
    await syncClientSession();
    router.refresh();
    setMessage({ panel, type: "success", text });
    showSuccess(text);
  };

  const toggleAccordion = (panel: string) => {
    setExpanded((prev) => (prev === panel ? false : panel));
    setMessage(null);
  };

  const handleNameUpdate = async () => {
    setLoading("name");
    setMessage(null);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: formData.name }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปเดตไม่สำเร็จ");
      await syncAfterAccountChange("name", "อัปเดตชื่อที่แสดงแล้ว");
    } catch (err: any) {
      setMessage({ panel: "name", type: "error", text: err.message });
    } finally {
      setLoading(null);
    }
  };

  const handleUsernameUpdate = async () => {
    setLoading("username");
    setMessage(null);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: formData.username }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปเดตไม่สำเร็จ");
      await syncAfterAccountChange("username", "อัปเดตชื่อผู้ใช้สำเร็จ");
    } catch (err: any) {
      setMessage({ panel: "username", type: "error", text: err.message });
    } finally {
      setLoading(null);
    }
  };

  const handleEmailUpdate = async () => {
    setLoading("email");
    setMessage(null);
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: formData.email }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปเดตไม่สำเร็จ");
      await syncAfterAccountChange("email", "อัปเดตอีเมลสำเร็จ");
    } catch (err: any) {
      setMessage({ panel: "email", type: "error", text: err.message });
    } finally {
      setLoading(null);
      setOpenEmailConfirm(false);
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setMessage({
        panel: "password",
        type: "error",
        text: "รหัสผ่านไม่ตรงกัน",
      });
      return;
    }
    const passwordValidation = validatePassword(passwordData.newPassword);
    if (!passwordValidation.isValid) {
      setMessage({
        panel: "password",
        type: "error",
        text: passwordValidation.errors[0] || "รหัสผ่านไม่ปลอดภัยพอ",
      });
      return;
    }
    setLoading("password");
    try {
      const res = await fetch("/api/user/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: hasPassword
            ? passwordData.currentPassword
            : undefined,
          newPassword: passwordData.newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "อัปเดตไม่สำเร็จ");
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      await syncAfterAccountChange(
        "password",
        hasPassword ? "เปลี่ยนรหัสผ่านสำเร็จ" : "ตั้งรหัสผ่านสำเร็จ",
      );
    } catch (err: any) {
      setMessage({ panel: "password", type: "error", text: err.message });
    } finally {
      setLoading(null);
    }
  };

  const handleCommentPrefToggle = async (pref: "sidebar" | "bottom") => {
    if (commentPrefPending.current) return;
    commentPrefPending.current = true;
    const next = new Set(commentPrefs);
    if (next.has(pref)) next.delete(pref);
    else next.add(pref);
    setCommentPrefs(next);
    setCommentPrefSaving(true);
    const value =
      next.has("sidebar") && next.has("bottom")
        ? "both"
        : next.has("sidebar")
          ? "sidebar"
          : next.has("bottom")
            ? "bottom"
            : "none";
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ commentPreference: value }),
      });

      if (!res.ok) {
        throw new Error("บันทึกการตั้งค่าความคิดเห็นไม่สำเร็จ");
      }

      confirmedCommentPrefs.current = new Set(next);
      showSuccess("อัปเดตรูปแบบความคิดเห็นแล้ว");
    } catch (error: any) {
      setCommentPrefs(new Set(confirmedCommentPrefs.current));
      showError(error.message || "บันทึกการตั้งค่าไม่สำเร็จ");
    } finally {
      commentPrefPending.current = false;
      setCommentPrefSaving(false);
    }
  };

  const settingsInputClass = cn(
    maggaInputClass,
    "bg-[#262626] hover:border-amber-400/45",
  );

  return (
    <div>
      {/* Breadcrumb */}
      <nav aria-label="breadcrumb" className="mb-6">
        <ol className="flex flex-wrap items-center gap-1.5 text-sm">
          <li>
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-magga-gold no-underline hover:text-magga-gold-hover"
            >
              <Home className="h-4 w-4" />
              <span>หน้าแรก</span>
            </Link>
          </li>
          <li aria-hidden="true" className="text-magga-text-muted">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li>
            {formData.username ? (
              <Link
                href={`/profile/${formData.username}`}
                className="text-magga-gold no-underline hover:text-magga-gold-hover"
              >
                โปรไฟล์ของฉัน
              </Link>
            ) : (
              <span className="text-magga-text-secondary">โปรไฟล์ของฉัน</span>
            )}
          </li>
          <li aria-hidden="true" className="text-magga-text-muted">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li aria-current="page" className="text-magga-text">
            ตั้งค่าบัญชี
          </li>
        </ol>
      </nav>

      <div className="mb-8 flex items-center gap-5 border-b border-white/[0.08] pb-6">
        <Avatar
          src={user.image || undefined}
          alt={formData.name || formData.username || "User"}
          size={60}
          className="border-2 border-white/[0.12] bg-[#262626] text-2xl font-bold text-magga-gold"
        >
          {(formData.name || formData.username || "U").charAt(0).toUpperCase()}
        </Avatar>
        <div className="min-w-0">
          <h1 className="mb-1 text-3xl font-bold tracking-[-0.4px] text-magga-text">
            ตั้งค่าบัญชี
          </h1>
          <p className="text-sm text-magga-text-secondary">
            จัดการข้อมูลโปรไฟล์ ความปลอดภัย บัญชีที่เชื่อมต่อ และตัวกรองการใช้งานของคุณ
          </p>
        </div>
      </div>

      <SectionHeading title="โปรไฟล์และความปลอดภัย" />

      {/* ชื่อที่แสดง */}
      <SettingsAccordion
        id="name"
        expanded={expanded === "name"}
        onToggle={() => toggleAccordion("name")}
        icon={<User className="h-4 w-4" />}
        label="ชื่อที่แสดง"
        summary={formData.name || "ยังไม่ได้ตั้งค่า"}
      >
        {message?.panel === "name" && (
          <Alert severity={message.type} className="mb-4">
            {message.text}
          </Alert>
        )}
        <div>
          <label htmlFor="settings-display-name" className={maggaLabelClass}>
            ชื่อที่แสดง
          </label>
          <input
            id="settings-display-name"
            type="text"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className={settingsInputClass}
          />
          <p className="mt-1 text-xs text-magga-text-muted">
            ชื่อนี้จะแสดงในโปรไฟล์และความคิดเห็น
          </p>
        </div>
        <div className="mt-4 flex justify-end">
          <MaggaGlassButton
            tone="gold"
            material="tinted"
            size="md"
            onClick={handleNameUpdate}
            disabled={loading === "name"}
            className="rounded-[10px] font-bold"
          >
            {loading === "name" ? (
              <Spinner size={18} className="text-[#141416]" />
            ) : (
              "บันทึก"
            )}
          </MaggaGlassButton>
        </div>
      </SettingsAccordion>

      {/* ชื่อผู้ใช้ */}
      <SettingsAccordion
        id="username"
        expanded={expanded === "username"}
        onToggle={() => toggleAccordion("username")}
        icon={<User className="h-4 w-4" />}
        label="ชื่อผู้ใช้"
        summary={formData.username || "ยังไม่ได้ตั้งค่า"}
      >
        {message?.panel === "username" && (
          <Alert severity={message.type} className="mb-4">
            {message.text}
          </Alert>
        )}
        <div>
          <label htmlFor="settings-username" className={maggaLabelClass}>
            ชื่อผู้ใช้ใหม่
          </label>
          <input
            id="settings-username"
            type="text"
            value={formData.username}
            onChange={(e) =>
              setFormData({ ...formData, username: e.target.value })
            }
            className={settingsInputClass}
          />
        </div>
        <div className="mt-4 flex justify-end">
          <MaggaGlassButton
            tone="gold"
            material="tinted"
            size="md"
            onClick={handleUsernameUpdate}
            disabled={loading === "username"}
            className="rounded-[10px] font-bold"
          >
            {loading === "username" ? (
              <Spinner size={18} className="text-[#141416]" />
            ) : (
              "บันทึก"
            )}
          </MaggaGlassButton>
        </div>
      </SettingsAccordion>

      {/* อีเมล */}
      <SettingsAccordion
        id="email"
        expanded={expanded === "email"}
        onToggle={() => toggleAccordion("email")}
        icon={<Mail className="h-4 w-4" />}
        label="อีเมล"
        summary={formData.email || "ยังไม่ได้ตั้งค่า"}
      >
        {message?.panel === "email" && (
          <Alert severity={message.type} className="mb-4">
            {message.text}
          </Alert>
        )}
        <div>
          <label htmlFor="settings-email" className={maggaLabelClass}>
            อีเมลใหม่
          </label>
          <input
            id="settings-email"
            type="email"
            value={formData.email}
            onChange={(e) =>
              setFormData({ ...formData, email: e.target.value })
            }
            className={settingsInputClass}
          />
        </div>
        <div className="mt-4 flex justify-end">
          <MaggaGlassButton
            tone="gold"
            material="tinted"
            size="md"
            onClick={() =>
              formData.email !== user.email
                ? setOpenEmailConfirm(true)
                : setMessage({
                    panel: "email",
                    type: "error",
                    text: "อีเมลยังไม่มีการเปลี่ยนแปลง",
                  })
            }
            disabled={loading === "email"}
            className="rounded-[10px] font-bold"
          >
            เปลี่ยนอีเมล
          </MaggaGlassButton>
        </div>
      </SettingsAccordion>

      {/* รหัสผ่าน */}
      <SettingsAccordion
        id="password"
        expanded={expanded === "password"}
        onToggle={() => toggleAccordion("password")}
        icon={<Lock className="h-4 w-4" />}
        label="รหัสผ่าน"
        summary={hasPassword ? "เปลี่ยนรหัสผ่าน" : "ตั้งรหัสผ่าน"}
      >
        {message?.panel === "password" && (
          <Alert severity={message.type} className="mb-4">
            {message.text}
          </Alert>
        )}
        <form onSubmit={handlePasswordUpdate} className="flex flex-col gap-3">
          {hasPassword && (
            <div>
              <label
                htmlFor="settings-current-password"
                className={maggaLabelClass}
              >
                รหัสผ่านปัจจุบัน
              </label>
              <input
                id="settings-current-password"
                type={showPwd ? "text" : "password"}
                value={passwordData.currentPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    currentPassword: e.target.value,
                  })
                }
                autoComplete="current-password"
                className={settingsInputClass}
              />
            </div>
          )}

          <div>
            <label htmlFor="settings-new-password" className={maggaLabelClass}>
              {hasPassword ? "รหัสผ่านใหม่" : "ตั้งรหัสผ่านใหม่"}
            </label>
            <div className="relative">
              <input
                id="settings-new-password"
                type={showPwd ? "text" : "password"}
                value={passwordData.newPassword}
                onChange={(e) =>
                  setPasswordData({
                    ...passwordData,
                    newPassword: e.target.value,
                  })
                }
                autoComplete="new-password"
                className={cn(settingsInputClass, "pr-11")}
              />
              <button
                type="button"
                onClick={() => setShowPwd(!showPwd)}
                aria-label={showPwd ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                aria-pressed={showPwd}
                className="absolute top-1/2 right-2 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-magga-text-secondary transition hover:bg-white/[0.06] hover:text-magga-text"
              >
                {showPwd ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="settings-confirm-password"
              className={maggaLabelClass}
            >
              ยืนยันรหัสผ่านใหม่
            </label>
            <input
              id="settings-confirm-password"
              type={showPwd ? "text" : "password"}
              value={passwordData.confirmPassword}
              onChange={(e) =>
                setPasswordData({
                  ...passwordData,
                  confirmPassword: e.target.value,
                })
              }
              autoComplete="new-password"
              className={settingsInputClass}
            />
          </div>

          <div className="mb-1 flex flex-wrap gap-1.5">
            {[
              {
                label: "8+ ตัวอักษร",
                ok: passwordData.newPassword.length >= 8,
              },
              {
                label: "ตัวพิมพ์ใหญ่",
                ok: /[A-Z]/.test(passwordData.newPassword),
              },
              {
                label: "ตัวพิมพ์เล็ก",
                ok: /[a-z]/.test(passwordData.newPassword),
              },
              { label: "ตัวเลข", ok: /[0-9]/.test(passwordData.newPassword) },
            ].map((req) => (
              <Chip
                key={req.label}
                label={req.label}
                tone={req.ok ? "emerald" : "default"}
                size="sm"
                className={cn(
                  "min-h-[22px] px-2 text-xs",
                  !req.ok &&
                    "border-white/20 bg-transparent text-magga-text-muted",
                )}
              />
            ))}
          </div>

          <div className="flex justify-end">
            <MaggaGlassButton
              type="submit"
              tone="gold"
              material="tinted"
              size="md"
              disabled={loading === "password"}
              className="rounded-[10px] font-bold"
            >
              {loading === "password" ? (
                <Spinner size={18} className="text-[#141416]" />
              ) : hasPassword ? (
                "เปลี่ยนรหัสผ่าน"
              ) : (
                "ตั้งรหัสผ่าน"
              )}
            </MaggaGlassButton>
          </div>
        </form>
      </SettingsAccordion>

      {/* บัญชีที่เชื่อมต่อ */}
      <SettingsAccordion
        id="linked"
        expanded={expanded === "linked"}
        onToggle={() => toggleAccordion("linked")}
        icon={<Link2 className="h-4 w-4" />}
        label="บัญชีที่เชื่อมต่อ"
        summary={
          linkedProviderState.includes("google")
            ? "เชื่อมต่อ Google แล้ว"
            : "เชื่อมต่อกับ Google"
        }
      >
        <div className="flex items-center justify-between gap-3 rounded-xl bg-[#262626] p-4">
          <div className="flex items-center gap-3">
            <GoogleBrandIcon
              className={cn(
                "h-7 w-7 shrink-0",
                !linkedProviderState.includes("google") && "opacity-60 grayscale",
              )}
            />
            <div>
              <p className="text-sm font-semibold text-magga-text">Google</p>
              <p className="text-xs text-magga-text-secondary">
                {linkedProviderState.includes("google")
                  ? "เชื่อมต่อแล้ว — สามารถใช้เข้าสู่ระบบได้"
                  : "ยังไม่ได้เชื่อมต่อ"}
              </p>
            </div>
          </div>
          {linkedProviderState.includes("google") ? (
            <Chip label="เชื่อมต่อแล้ว" tone="info" size="sm" />
          ) : (
            <MaggaGlassButton
              tone="neutral"
              material="tinted"
              size="sm"
              icon={<Link2 className="h-4 w-4" />}
              iconPosition="start"
              onClick={async () => {
                try {
                  await linkSocial({
                    provider: "google",
                    callbackURL: "/settings",
                  });
                } catch {
                  showError("เชื่อมต่อ Google ไม่สำเร็จ");
                }
              }}
              className="rounded-lg border-amber-400/40 text-magga-gold hover:border-magga-gold"
            >
              เชื่อมต่อ
            </MaggaGlassButton>
          )}
        </div>
        {linkedProviderState.includes("google") && (
          <p className="mt-3 text-xs text-magga-text-secondary">
            บัญชี Google เชื่อมต่ออยู่แล้ว การเข้าสู่ระบบครั้งต่อไปสามารถใช้ Google ได้โดยไม่ต้องใส่รหัสผ่าน
          </p>
        )}
      </SettingsAccordion>

      <SectionHeading title="การแสดงผล" />

      {/* ความคิดเห็น */}
      <SettingsAccordion
        id="comments"
        expanded={expanded === "comments"}
        onToggle={() => toggleAccordion("comments")}
        icon={<MessageSquare className="h-4 w-4" />}
        label="รูปแบบการแสดงความคิดเห็น"
        summary={
          commentPrefs.size === 0
            ? "ซ่อนทั้งหมด"
            : commentPrefs.size === 2
              ? "แสดงทั้งสองแบบ"
              : commentPrefs.has("sidebar")
                ? "แสดงข้างรูป (ทีละหน้า)"
                : "แสดงท้ายเรื่อง"
        }
      >
        <p className="mb-4 text-sm text-magga-text-secondary">
          เลือกว่าจะให้แสดงกล่องความคิดเห็นแบบใดบ้าง (กดซ้ำเพื่อซ่อน)
        </p>
        <div className="flex flex-col gap-2">
          {(
            [
              {
                value: "sidebar",
                label: "ข้างรูป (ทีละหน้า)",
                desc: "แสดงความคิดเห็นข้างรูปแต่ละหน้า",
                Icon: PanelRight,
              },
              {
                value: "bottom",
                label: "ท้ายเรื่อง",
                desc: "แสดงความคิดเห็นรวมไว้ท้ายเรื่อง",
                Icon: ArrowDownToLine,
              },
            ] as const
          ).map(({ value, label, desc, Icon }) => {
            const active = commentPrefs.has(value);
            return (
              <button
                key={value}
                type="button"
                onClick={() => void handleCommentPrefToggle(value)}
                aria-pressed={active}
                className={cn(
                  "flex w-full cursor-pointer items-center gap-4 rounded-xl border p-3.5 text-left transition hover:bg-amber-400/[0.06]",
                  active
                    ? "border-amber-400/40 bg-amber-400/[0.08]"
                    : "border-white/[0.06] bg-[#262626]",
                )}
              >
                <Icon
                  className={cn(
                    "h-[22px] w-[22px] shrink-0",
                    active ? "text-magga-gold" : "text-magga-text-secondary",
                  )}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-magga-text">
                    {label}
                  </p>
                  <p className="text-xs text-magga-text-secondary">{desc}</p>
                </div>
                {commentPrefSaving ? (
                  <Spinner size={16} />
                ) : active ? (
                  <Chip
                    label="ใช้งานอยู่"
                    tone="gold"
                    size="sm"
                    className="min-h-[22px] px-2 text-xs"
                  />
                ) : (
                  <Chip
                    label="ซ่อน"
                    tone="default"
                    size="sm"
                    className="min-h-[22px] px-2 text-xs text-magga-text-muted"
                  />
                )}
              </button>
            );
          })}
        </div>
      </SettingsAccordion>

      <SectionHeading title="ความเป็นส่วนตัวและตัวกรอง" />

      {/* ผู้ใช้ที่บล็อก */}
      <SettingsAccordion
        id="blocked-users"
        expanded={expanded === "blocked-users"}
        onToggle={() => toggleAccordion("blocked-users")}
        icon={<Ban className="h-4 w-4" />}
        label="ผู้ใช้ที่บล็อก"
        summary="จัดการผู้ใช้ที่บล็อก"
        badge={
          liveBlockedUserCount > 0 ? (
            <Chip
              label={liveBlockedUserCount}
              tone="default"
              size="sm"
              className="min-h-[20px] px-2 text-xs text-magga-text-secondary"
            />
          ) : undefined
        }
      >
        <BlockedUsersPanel onCountChange={setLiveBlockedUserCount} />
      </SettingsAccordion>

      {/* แท็กที่บล็อก */}
      <SettingsAccordion
        id="blocked-tags"
        expanded={expanded === "blocked-tags"}
        onToggle={() => toggleAccordion("blocked-tags")}
        icon={<Tag className="h-4 w-4" />}
        label="แท็กที่บล็อก"
        summary="จัดการแท็กที่บล็อก"
        badge={
          liveBlockedTagCount > 0 ? (
            <Chip
              label={liveBlockedTagCount}
              tone="default"
              size="sm"
              className="min-h-[20px] px-2 text-xs text-magga-text-secondary"
            />
          ) : undefined
        }
      >
        <BlockedTagsPanel onCountChange={setLiveBlockedTagCount} />
      </SettingsAccordion>

      {/* Email Confirmation Dialog */}
      <Modal
        open={openEmailConfirm}
        onClose={() => setOpenEmailConfirm(false)}
        maxWidth="xs"
        title={
          <span className="inline-flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-magga-gold" />
            <span>ยืนยันการเปลี่ยนอีเมล</span>
          </span>
        }
        className="border-white/10 bg-[#1e1e22] text-magga-text"
      >
        <div className="p-5">
          <p className="text-sm leading-relaxed text-magga-text-secondary">
            ต้องการเปลี่ยนอีเมลเป็น{" "}
            <strong className="text-magga-text">{formData.email}</strong>{" "}
            ใช่หรือไม่?
            <br />
            <br />
            การเปลี่ยนอีเมลอาจส่งผลต่อการเข้าสู่ระบบด้วย Google หากใช้อีเมลเดิม
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <MaggaGlassButton
              tone="neutral"
              material="tinted"
              size="md"
              onClick={() => setOpenEmailConfirm(false)}
              className="rounded-[10px]"
            >
              ยกเลิก
            </MaggaGlassButton>
            <MaggaGlassButton
              tone="gold"
              material="tinted"
              size="md"
              onClick={handleEmailUpdate}
              disabled={loading === "email"}
              className="rounded-[10px] font-bold"
            >
              {loading === "email" ? (
                <Spinner size={18} className="text-[#141416]" />
              ) : (
                "ยืนยัน"
              )}
            </MaggaGlassButton>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function BlockedUsersPanel({
  onCountChange,
}: {
  onCountChange?: (n: number) => void;
}) {
  const {
    items: blockedList,
    loading: loadingData,
    busy: removing,
    error,
    mutate,
    refresh,
  } = useBlockedItems<any>(
    "/api/user/blocked-users",
    "blockedUsers",
    onCountChange,
  );
  const handleUnblock = async (blockedUserId: string) => {
    await mutate(
      blockedUserId,
      `/api/user/blocked-users?blockedUserId=${encodeURIComponent(blockedUserId)}`,
      { method: "DELETE" },
      (items) => items.filter((item) => item.blockedUserId !== blockedUserId),
    );
  };

  if (loadingData) {
    return (
      <div className="flex justify-center py-4">
        <Spinner size={24} />
      </div>
    );
  }

  if (blockedList.length === 0 && !error) {
    return (
      <p className="text-sm text-magga-text-secondary">
        ยังไม่มีผู้ใช้ที่บล็อก
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {error && (
        <Alert
          severity="error"
          action={
            <button
              type="button"
              onClick={refresh}
              className={cn(maggaGhostBtnClass, "min-h-[32px] px-2.5 text-xs text-red-100 hover:bg-white/10")}
            >
              ลองใหม่
            </button>
          }
        >
          {error}
        </Alert>
      )}
      {blockedList.map((item) => (
        <div
          key={item.id}
          className="flex items-center gap-3 rounded-xl bg-[#262626] p-3"
        >
          <Avatar
            src={item.blockedUser?.image}
            alt=""
            size={32}
            className="bg-[#404040] text-sm"
          >
            {(item.blockedUser?.name || "?").charAt(0).toUpperCase()}
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-magga-text">
              {item.blockedUser?.name || "ผู้ใช้"}
            </p>
            {item.blockedUser?.username && (
              <p className="text-xs text-magga-text-secondary">
                @{item.blockedUser.username}
              </p>
            )}
          </div>
          <MaggaGlassButton
            tone="danger"
            material="tinted"
            size="sm"
            onClick={() => void handleUnblock(item.blockedUserId)}
            disabled={Boolean(removing)}
            className="min-w-[88px] rounded-lg"
          >
            {removing === item.blockedUserId ? (
              <Spinner size={14} className="text-white" />
            ) : (
              "ยกเลิกบล็อก"
            )}
          </MaggaGlassButton>
        </div>
      ))}
    </div>
  );
}

function BlockedTagsPanel({
  onCountChange,
}: {
  onCountChange?: (n: number) => void;
}) {
  const {
    items: blockedList,
    loading: loadingData,
    busy: removing,
    error,
    mutate,
    refresh,
    actor,
  } = useBlockedItems<any>(
    "/api/user/blocked-tags",
    "blockedTags",
    onCountChange,
  );
  const [search, setSearch] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [allTags, setAllTags] = useState<any[]>([]);
  const [tagsError, setTagsError] = useState("");
  const [tagsReload, setTagsReload] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setSearch("");
    setSearchResults([]);
    setAllTags([]);
    setTagsError("");
    if (actor)
      void fetch("/api/tags", { signal: controller.signal })
        .then(async (response) => {
          if (!response.ok) throw new Error("ไม่สามารถโหลดแท็กได้");
          const data = await response.json();
          if (!controller.signal.aborted) setAllTags(data);
        })
        .catch(() => {
          if (!controller.signal.aborted) setTagsError("ไม่สามารถโหลดแท็กได้");
        });
    return () => controller.abort();
  }, [actor, tagsReload]);

  const handleSearch = (q: string) => {
    setSearch(q);
    if (!q.trim()) {
      setSearchResults([]);
      return;
    }
    const lower = q.toLowerCase();
    const blockedTagIds = new Set(blockedList.map((item) => item.tagId));
    setSearchResults(
      allTags.filter(
        (t) => !blockedTagIds.has(t.id) && t.name.toLowerCase().includes(lower),
      ),
    );
  };

  const handleBlockTag = async (tagId: string, tagName: string) => {
    const acknowledged = await mutate(
      tagId,
      "/api/user/blocked-tags",
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tagId }),
      },
      (items) =>
        items.some((item) => item.tagId === tagId)
          ? items
          : [...items, { id: crypto.randomUUID(), tagId, tag: { name: tagName } }],
    );
    if (acknowledged) {
      setSearch("");
      setSearchResults([]);
    }
  };

  const handleUnblock = async (tagId: string) => {
    await mutate(
      tagId,
      `/api/user/blocked-tags?tagId=${encodeURIComponent(tagId)}`,
      { method: "DELETE" },
      (items) => items.filter((item) => item.tagId !== tagId),
    );
  };

  if (loadingData) {
    return (
      <div className="flex justify-center py-4">
        <Spinner size={24} />
      </div>
    );
  }

  return (
    <div>
      {error && (
        <Alert
          severity="error"
          className="mb-2"
          action={
            <button
              type="button"
              onClick={refresh}
              className={cn(maggaGhostBtnClass, "min-h-[32px] px-2.5 text-xs text-red-100 hover:bg-white/10")}
            >
              ลองใหม่
            </button>
          }
        >
          {error}
        </Alert>
      )}
      {tagsError && (
        <Alert
          severity="error"
          className="mb-2"
          action={
            <button
              type="button"
              onClick={() => setTagsReload((value) => value + 1)}
              className={cn(maggaGhostBtnClass, "min-h-[32px] px-2.5 text-xs text-red-100 hover:bg-white/10")}
            >
              ลองใหม่
            </button>
          }
        >
          {tagsError}
        </Alert>
      )}

      <div className="mb-3">
        <label htmlFor="settings-block-tag-search" className={maggaLabelClass}>
          ค้นหาแท็กที่ต้องการบล็อก
        </label>
        <input
          id="settings-block-tag-search"
          type="text"
          placeholder="ค้นหาแท็กที่ต้องการบล็อก"
          value={search}
          onChange={(e) => handleSearch(e.target.value)}
          className={cn(maggaInputClass, "bg-[#262626] hover:border-amber-400/45")}
        />
      </div>

      {searchResults.length > 0 && (
        <div className="mb-4 overflow-hidden rounded-xl bg-[#262626]">
          {searchResults.slice(0, 8).map((tag) => (
            <button
              key={tag.id}
              type="button"
              disabled={Boolean(removing)}
              onClick={() => {
                if (!removing) void handleBlockTag(tag.id, tag.name);
              }}
              className="flex w-full cursor-pointer items-center justify-between px-4 py-2.5 text-left transition hover:bg-amber-400/[0.08] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <span className="text-sm text-magga-text">{tag.name}</span>
              <span className="text-xs font-semibold text-magga-gold">
                + บล็อก
              </span>
            </button>
          ))}
        </div>
      )}

      {blockedList.length === 0 ? (
        <p className="text-sm text-magga-text-secondary">
          ยังไม่มีแท็กที่บล็อก
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {blockedList.map((item) => (
            <Chip
              key={item.id}
              label={item.tag?.name || item.tagId}
              icon={
                removing === item.tagId ? <Spinner size={12} /> : undefined
              }
              onDelete={
                removing ? undefined : () => void handleUnblock(item.tagId)
              }
              className="border-white/10 bg-white/[0.06] text-magga-text"
            />
          ))}
        </div>
      )}
    </div>
  );
}
