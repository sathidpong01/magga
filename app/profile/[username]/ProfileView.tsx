"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Calendar,
  Camera,
  ChevronRight,
  Home,
  MessageCircle,
  Pencil,
  User,
} from "lucide-react";
import {
  Avatar,
  Chip,
  MaggaGlassButton,
  Modal,
  Spinner,
} from "@/app/components/ui/primitives";
import { GoogleBrandIcon } from "@/app/components/ui/icons";
import { syncClientSession } from "@/lib/auth-client";
import { useToast } from "@/app/contexts/ToastContext";

interface ProfileUser {
  id: string;
  name: string | null;
  username: string | null;
  image: string | null;
  email: string | null;
  createdAt: Date;
  role: string;
}

interface Props {
  profileUser: ProfileUser;
  isOwnProfile: boolean;
}

function formatJoinDate(date: Date): string {
  const d = new Date(date);
  const now = new Date();
  const diffMs = now.getTime() - d.getTime();
  const diffYears = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 365));
  const diffMonths = Math.floor(diffMs / (1000 * 60 * 60 * 24 * 30));

  const dateStr = d.toLocaleDateString("th-TH", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (diffYears >= 1) {
    return `${dateStr} (${diffYears} ปีที่แล้ว)`;
  }

  if (diffMonths >= 1) {
    return `${dateStr} (${diffMonths} เดือนที่แล้ว)`;
  }

  return dateStr;
}

const rowClass =
  "flex items-center rounded-xl border border-white/[0.08] bg-[#1e1e22] p-4 text-inherit no-underline transition hover:border-magga-gold/35 hover:bg-[#26262c] hover:shadow-[0_6px_20px_rgba(0,0,0,0.3)]";

export default function ProfileView({ profileUser, isOwnProfile }: Props) {
  const router = useRouter();
  const { showSuccess } = useToast();
  const displayName = profileUser.name || profileUser.username || "ผู้ใช้";
  const joinDate = formatJoinDate(profileUser.createdAt);
  const profileSlug = profileUser.username || profileUser.id;

  const [avatarSrc, setAvatarSrc] = useState(profileUser.image || "");
  const [previewSrc, setPreviewSrc] = useState<string | null>(null);
  const [previewFile, setPreviewFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) {
        return;
      }

      if (file.size > 5 * 1024 * 1024) {
        setUploadError("ไฟล์ต้องมีขนาดไม่เกิน 5MB");
        return;
      }

      setUploadError("");
      setPreviewFile(file);
      const reader = new FileReader();
      reader.onload = (ev) => setPreviewSrc(ev.target?.result as string);
      reader.readAsDataURL(file);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    [],
  );

  const handleConfirmUpload = useCallback(async () => {
    if (!previewFile) {
      return;
    }

    setUploading(true);
    setUploadError("");

    try {
      const form = new FormData();
      form.append("file", previewFile);
      const res = await fetch("/api/user/avatar", { method: "POST", body: form });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "อัปโหลดไม่สำเร็จ");
      }

      setAvatarSrc(data.imageUrl);
      await syncClientSession();
      router.refresh();
      showSuccess("อัปเดตรูปโปรไฟล์แล้ว");
      setPreviewSrc(null);
      setPreviewFile(null);
    } catch (err: any) {
      setUploadError(err.message);
    } finally {
      setUploading(false);
    }
  }, [previewFile, router, showSuccess]);

  const avatarElement = (
    <>
      <Avatar
        src={avatarSrc || undefined}
        alt={displayName}
        size={104}
        className="border-2 border-white/[0.12] bg-[#26262c] text-4xl"
      >
        {displayName.charAt(0).toUpperCase()}
      </Avatar>
      {isOwnProfile && (
        <span className="absolute right-0 bottom-0 flex h-[30px] w-[30px] items-center justify-center rounded-full border-2 border-[#141416] bg-magga-gold text-[#141416]">
          <Camera className="h-[15px] w-[15px]" />
        </span>
      )}
    </>
  );

  return (
    <div>
      <nav aria-label="breadcrumb" className="mb-6">
        <ol className="flex flex-nowrap items-center gap-1.5 overflow-x-auto text-sm">
          <li className="shrink-0">
            <Link
              href="/"
              className="inline-flex items-center gap-1 text-magga-gold no-underline hover:text-magga-gold-hover"
            >
              <Home className="h-4 w-4" />
              <span>หน้าแรก</span>
            </Link>
          </li>
          <li aria-hidden="true" className="shrink-0 text-magga-text-muted">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li className="shrink-0 text-magga-text-secondary">
            {isOwnProfile ? "โปรไฟล์ของฉัน" : displayName}
          </li>
          <li aria-hidden="true" className="shrink-0 text-magga-text-muted">
            <ChevronRight className="h-4 w-4" />
          </li>
          <li aria-current="page" className="shrink-0 text-[#fafafa]">
            โปรไฟล์
          </li>
        </ol>
      </nav>

      <div className="mb-6 overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#1e1e22]">
        <div className="px-5 pt-6 pb-5 sm:px-7 sm:pt-7 sm:pb-6">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            {isOwnProfile ? (
              <button
                type="button"
                aria-label={`เปลี่ยนรูปโปรไฟล์ ${displayName}`}
                onClick={() => fileInputRef.current?.click()}
                className="relative shrink-0 cursor-pointer rounded-full border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-magga-gold-hover"
              >
                {avatarElement}
              </button>
            ) : (
              <div className="relative shrink-0 rounded-full">
                {avatarElement}
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handleFileSelect}
            />

            <div className="min-w-0 flex-1">
              <div className="mb-1.5 flex flex-wrap items-center gap-2">
                <h1 className="text-3xl font-bold tracking-[-0.5px] text-magga-text">
                  {displayName}
                </h1>
                {profileUser.role === "admin" && (
                  <Chip
                    label="ผู้ดูแล"
                    tone="danger"
                    size="sm"
                    className="min-h-[22px] px-2 text-xs"
                  />
                )}
              </div>

              <p className="max-w-[520px] text-sm leading-[1.8] text-[#9b9b9b]">
                {isOwnProfile
                  ? "จัดการข้อมูลโปรไฟล์ บัญชี Google และดูความคิดเห็นทั้งหมดของคุณได้ที่นี่"
                  : "พื้นที่โปรไฟล์สาธารณะของสมาชิกคนนี้"}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {profileUser.username && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-[#d4d4d4]">
                    <User className="h-4 w-4 text-[#fbbf24]" />
                    <span>@{profileUser.username}</span>
                  </span>
                )}

                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-white/[0.04] px-3 py-1.5 text-xs font-semibold text-[#d4d4d4]">
                  <Calendar className="h-4 w-4 text-magga-gold" />
                  <span>สมาชิกตั้งแต่ {joinDate}</span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {isOwnProfile ? (
        <div className="flex flex-col gap-3">
          <Link href="/settings?section=name" className={rowClass}>
            <div className="mr-4 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-magga-gold">
              <Pencil className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <span className="block text-xs leading-[1.75] text-magga-gold">
                โปรไฟล์
              </span>
              <span className="text-sm font-medium text-magga-text">
                ตั้งชื่อที่แสดงและรายละเอียดบัญชี
              </span>
            </div>
            <ChevronRight className="h-5 w-5 text-[#a3a3a3]" />
          </Link>

          <Link href="/settings?section=linked" className={rowClass}>
            <div className="mr-4 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-magga-gold">
              <GoogleBrandIcon className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <span className="block text-xs leading-[1.75] text-magga-gold">
                การเข้าสู่ระบบ
              </span>
              <span className="text-sm font-medium text-magga-text">
                จัดการ Google และความปลอดภัย
              </span>
            </div>
            <ChevronRight className="h-5 w-5 text-[#a3a3a3]" />
          </Link>

          <Link href={`/profile/${profileSlug}/comments`} className={rowClass}>
            <div className="mr-4 flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl bg-amber-400/10 text-magga-gold">
              <MessageCircle className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <span className="block text-xs leading-[1.75] text-magga-gold">
                ประวัติ
              </span>
              <span className="text-sm font-medium text-magga-text">
                ความคิดเห็นทั้งหมด
              </span>
            </div>
            <ChevronRight className="h-5 w-5 text-[#a3a3a3]" />
          </Link>
        </div>
      ) : (
        <div className="mt-4 px-1">
          <p className="text-sm text-[#737373]">
            โปรไฟล์นี้แสดงข้อมูลสาธารณะของสมาชิกเท่านั้น
          </p>
        </div>
      )}

      <Modal
        open={Boolean(previewSrc)}
        onClose={() => {
          if (!uploading) {
            setPreviewSrc(null);
            setPreviewFile(null);
          }
        }}
        title="ยืนยันการเปลี่ยนรูปโปรไฟล์"
        maxWidth="xs"
        disableBackdropClose={uploading}
        className="max-w-[360px] rounded-2xl border-white/[0.08] bg-[#24242a] text-[#fafafa]"
      >
        <div className="px-6 py-5">
          {previewSrc && (
            <div className="flex flex-col items-center gap-4">
              <Avatar
                src={previewSrc}
                alt="preview"
                size={120}
                className="border-[3px] border-amber-400/40"
              />
              <p className="text-center text-sm text-[#a3a3a3]">
                หลังจากยืนยันแล้ว รูปโปรไฟล์จะถูกอัปเดตทันที
                <br />
                <span className="text-xs text-[#f87171]">
                  (เปลี่ยนแล้วไม่สามารถย้อนกลับเป็นรูปเดิมได้)
                </span>
              </p>
              {uploadError && (
                <p className="text-sm text-[#f87171]">{uploadError}</p>
              )}
            </div>
          )}

          <div className="mt-5 flex justify-end gap-2">
            <MaggaGlassButton
              tone="neutral"
              material="tinted"
              size="md"
              onClick={() => {
                setPreviewSrc(null);
                setPreviewFile(null);
              }}
              disabled={uploading}
              className="rounded-[10px]"
            >
              ยกเลิก
            </MaggaGlassButton>
            <MaggaGlassButton
              tone="gold"
              material="tinted"
              size="md"
              onClick={handleConfirmUpload}
              disabled={uploading}
              className="rounded-[10px] font-bold"
            >
              {uploading ? (
                <Spinner size={18} className="text-[#141416]" />
              ) : (
                "ยืนยันเปลี่ยนรูป"
              )}
            </MaggaGlassButton>
          </div>
        </div>
      </Modal>
    </div>
  );
}
