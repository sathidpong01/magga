"use client";

import AdvertisementsLoading from "./loading";

import { useState, useEffect, useCallback, useRef } from "react";
import {
  Plus,
  Pencil,
  Trash2,
  CloudUpload,
  Copy,
  RefreshCw,
} from "lucide-react";
import {
  adCtr,
  getAdvertisementLinks,
  maxAdvertisementLinks,
  normalizeAdvertisementLink,
} from "@/lib/advertisements";
import { advertisementsColumns } from "@/app/components/dashboard/moderation-list-layout";
import Image from "next/image";
import { authFetch } from "@/lib/auth-fetch";
import { cn } from "@/lib/cn";
import {
  dashboardTableContainerClass,
  dashboardTableHeadCellClass,
  dashboardTableRowClass,
} from "@/app/components/dashboard/system";
import {
  Alert,
  Chip,
  MaggaGlassButton,
  Modal,
  Pagination,
  Skeleton,
  Spinner,
  Tooltip,
  maggaGhostBtnClass,
  maggaIconButtonClass,
  maggaInputClass,
  maggaLabelClass,
  maggaSelectClass,
} from "@/app/components/ui/primitives";

interface Advertisement {
  id: string;
  type: string;
  title: string;
  imageUrl: string;
  linkUrl: string | null;
  linkUrls?: string[] | null;
  content: string | null;
  placement: string;
  repeatCount: number;
  isActive: boolean;
  targetDevice: string;
  impressions: number;
  clicks: number;
}

const PLACEMENTS = [
  { value: "grid", label: "แทรกในกริด" },
  { value: "header", label: "ใต้หัวเว็บ" },
  { value: "footer", label: "เหนือท้ายเว็บ" },
  { value: "manga-end", label: "ท้ายตอน" },
  { value: "floating", label: "ปุ่มลอย" },
  { value: "modal", label: "โมดัล" },
];

const TYPES = [
  { value: "affiliate", label: "ลิงก์แนะนำ" },
  { value: "promptpay", label: "พร้อมเพย์" },
];

function ToggleSwitch({
  checked,
  disabled,
  onChange,
  ariaLabel,
  size = "md",
}: {
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
  ariaLabel?: string;
  size?: "sm" | "md";
}) {
  const isSm = size === "sm";
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer items-center rounded-full border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-[#f59e0b] disabled:cursor-not-allowed disabled:opacity-45",
        isSm ? "h-5 w-9" : "h-6 w-11",
        checked
          ? "border-[#f59e0b]/60 bg-[#d97706]"
          : "border-white/15 bg-white/10"
      )}
    >
      <span
        className={cn(
          "pointer-events-none inline-block rounded-full bg-[#f4f4f5] shadow transition-transform",
          isSm ? "h-3.5 w-3.5" : "h-4 w-4",
          checked
            ? isSm
              ? "translate-x-[18px]"
              : "translate-x-[22px]"
            : "translate-x-[3px]"
        )}
      />
    </button>
  );
}

// Placement Preview Component - แสดงตัวอย่างตรงกับของจริง (ไม่แสดง title)
function PlacementPreview({
  placement,
  imageUrl,
}: {
  placement: string;
  imageUrl?: string;
  title?: string;
}) {
  const previewImage = imageUrl || null;

  const renderPreview = () => {
    switch (placement) {
      case "grid":
        return (
          <div className="flex justify-center gap-2">
            <Skeleton variant="rectangular" width={70} height={100} className="rounded" />
            <div className="relative h-[100px] w-[70px] overflow-hidden rounded-lg border border-white/[0.08] bg-[#1e1e22]">
              {previewImage ? (
                <Image
                  src={previewImage}
                  alt=""
                  fill
                  sizes="70px"
                  style={{ objectFit: "cover" }}
                />
              ) : (
                <div className="flex h-full items-center justify-center bg-[#24242a]">
                  <span className="text-[8px] text-[#a1a1aa]">AD</span>
                </div>
              )}
            </div>
            <Skeleton variant="rectangular" width={70} height={100} className="rounded" />
          </div>
        );

      case "header":
        return (
          <div className="w-full">
            <Skeleton variant="rectangular" height={30} className="mb-2 rounded" />
            <div className="mb-2 flex justify-center bg-transparent">
              {previewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewImage}
                  alt=""
                  width={240}
                  height={60}
                  className="h-[60px] w-full rounded object-contain"
                />
              ) : (
                <Skeleton variant="rectangular" width="100%" height={50} className="rounded" />
              )}
            </div>
            <Skeleton variant="rectangular" height={80} className="rounded" />
          </div>
        );

      case "footer":
        return (
          <div className="w-full">
            <Skeleton variant="rectangular" height={80} className="mb-2 rounded" />
            <div className="mb-2 flex justify-center bg-transparent">
              {previewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewImage}
                  alt=""
                  width={240}
                  height={60}
                  className="h-[60px] w-full rounded object-contain"
                />
              ) : (
                <Skeleton variant="rectangular" width="100%" height={50} className="rounded" />
              )}
            </div>
            <Skeleton variant="rectangular" height={25} className="rounded" />
          </div>
        );

      case "manga-end":
        return (
          <div className="w-full">
            <Skeleton variant="rectangular" height={60} className="mb-2 rounded" />
            <p className="mb-2 text-center text-xs text-[#a1a1aa]">จบตอน</p>
            <div className="flex justify-center bg-transparent">
              {previewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewImage}
                  alt=""
                  width={240}
                  height={60}
                  className="h-[60px] w-full rounded object-contain"
                />
              ) : (
                <Skeleton variant="rectangular" width="80%" height={50} className="rounded" />
              )}
            </div>
          </div>
        );

      case "floating":
        return (
          <div className="relative h-[160px] w-full rounded-[10px] bg-[#1e1e22]">
            <Skeleton
              variant="rectangular"
              className="absolute top-2 right-2 left-2 h-[80px] rounded-lg"
            />
            <div className="absolute right-2 bottom-2 w-[80px] overflow-hidden rounded-lg border border-white/[0.08] bg-[#24242a] shadow-[0_4px_20px_rgba(0,0,0,0.5)]">
              {previewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewImage}
                  alt=""
                  width={80}
                  height={100}
                  className="block h-auto w-full"
                />
              ) : (
                <Skeleton variant="rectangular" width="100%" height={100} />
              )}
            </div>
          </div>
        );

      case "modal":
        return (
          <div className="relative flex h-[160px] w-full items-center justify-center rounded bg-black/60">
            <div className="max-w-[120px] overflow-hidden rounded-lg bg-transparent shadow-[0_25px_50px_-12px_rgba(0,0,0,0.5)]">
              {previewImage ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewImage}
                  alt=""
                  width={120}
                  height={90}
                  className="block h-auto max-h-[120px] w-full"
                />
              ) : (
                <Skeleton variant="rectangular" width={120} height={90} />
              )}
            </div>
          </div>
        );

      default:
        return <p className="text-sm text-[#a1a1aa]">เลือกตำแหน่ง</p>;
    }
  };

  return (
    <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.025)]">
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-[#f59e0b]">ตัวอย่างสด</span>
        <Chip
          size="sm"
          tone="gold"
          label={
            PLACEMENTS.find((p) => p.value === placement)?.label ||
            "เลือกตำแหน่ง"
          }
          className="min-h-[24px] rounded-md px-2 text-[0.72rem]"
        />
      </div>
      <div className="rounded-[10px] border border-white/[0.04] bg-black/25 p-2.5">
        {renderPreview()}
      </div>
      <p className="mt-3 text-[10px] leading-[1.75] font-semibold text-[#a1a1aa]">
        * ชื่อโฆษณาใช้สำหรับจัดการภายในเท่านั้น ผู้ใช้จะไม่เห็นข้อความนี้
      </p>
    </div>
  );
}

export default function AdvertisementsPage() {
  const [ads, setAds] = useState<Advertisement[]>([]);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAd, setEditingAd] = useState<Advertisement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [query, setQuery] = useState("");
  const activeRequest = useRef<AbortController | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [placementFilter, setPlacementFilter] = useState("all");
  const [deviceFilter, setDeviceFilter] = useState("all");
  const [saving, setSaving] = useState(false);
  const [linkErrors, setLinkErrors] = useState<Record<number, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Delete confirmation modal
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletingAd, setDeletingAd] = useState<Advertisement | null>(null);

  const [formData, setFormData] = useState({
    type: "affiliate",
    title: "",
    imageUrl: "",
    linkUrls: [""],
    content: "",
    placement: "grid",
    repeatCount: 1,
    isActive: false,
    targetDevice: "all",
  });

  const fetchAds = useCallback(async () => {
    activeRequest.current?.abort();
    const controller = new AbortController();
    activeRequest.current = controller;
    setLoading(true);
    setError(null);
    try {
      const res = await authFetch(
        `/api/advertisements?${new URLSearchParams({
          all: "true",
          paged: "true",
          page: String(page),
          search: query,
          status: statusFilter,
          placement: placementFilter,
          device: deviceFilter,
        })}`,
        { signal: controller.signal }
      );
      if (!res.ok) throw new Error("โหลดโฆษณาไม่สำเร็จ");
      const data = await res.json();
      if (!controller.signal.aborted) {
        setAds(data.items);
        setHasMore(data.hasMore);
      }
    } catch {
      if (!controller.signal.aborted)
        setError("โหลดโฆษณาไม่สำเร็จ กรุณาลองอีกครั้ง");
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  }, [page, query, statusFilter, placementFilter, deviceFilter]);

  useEffect(() => {
    fetchAds();
  }, [fetchAds]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => () => activeRequest.current?.abort(), []);

  const filteredAds = ads;
  const totalPages = page + (hasMore ? 1 : 0);
  const paginatedAds = ads;
  useEffect(() => setPage(1), [statusFilter, placementFilter, deviceFilter]);

  const handleOpenDialog = (ad?: Advertisement) => {
    setLinkErrors({});
    setError(null);
    if (ad) {
      setEditingAd(ad);
      setFormData({
        type: ad.type,
        title: ad.title,
        imageUrl: ad.imageUrl,
        linkUrls: getAdvertisementLinks(ad).length
          ? getAdvertisementLinks(ad)
          : [""],
        content: ad.content || "",
        placement: ad.placement,
        repeatCount: ad.repeatCount || 1,
        isActive: ad.isActive,
        targetDevice: ad.targetDevice || "all",
      });
      setPreviewUrl(ad.imageUrl);
    } else {
      setEditingAd(null);
      setFormData({
        type: "affiliate",
        title: "",
        imageUrl: "",
        linkUrls: [""],
        content: "",
        placement: "grid",
        repeatCount: 1,
        isActive: false,
        targetDevice: "all",
      });
      setPreviewUrl(null);
    }
    setDialogOpen(true);
  };

  const handleCloseDialog = () => {
    if (saving || uploading) return;
    setDialogOpen(false);
    setEditingAd(null);
    setError(null);
    setPreviewUrl(null);
  };

  const handleDuplicate = (ad: Advertisement) => {
    handleOpenDialog(ad);
    setEditingAd(null);
    setFormData((current) => ({
      ...current,
      title: `${ad.title} (สำเนา)`,
      isActive: false,
    }));
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setPreviewUrl(null);
    setUploading(true);
    setError(null);

    try {
      const formDataUpload = new FormData();
      formDataUpload.append("file", file);

      const res = await authFetch("/api/advertisements/upload", {
        method: "POST",
        body: formDataUpload,
      });

      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("เซสชันหมดอายุ กรุณารีเฟรชหน้าแล้วลองใหม่");
      }

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || data.debug || "อัปโหลดไม่สำเร็จ");
      }

      setFormData((prev) => ({ ...prev, imageUrl: data.imageUrl }));
      setPreviewUrl(data.imageUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
      setPreviewUrl(null);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async () => {
    if (saving || uploading) return;
    if (!formData.imageUrl) {
      setError("กรุณาอัปโหลดรูปภาพ");
      return;
    }

    const linkUrls = formData.linkUrls
      .map((link) => link.trim())
      .filter(Boolean);
    const invalidLinks: Record<number, string> = {};
    formData.linkUrls.forEach((link, index) => {
      if (link.trim() && !normalizeAdvertisementLink(link))
        invalidLinks[index] =
          "ใช้ URL ที่ขึ้นต้นด้วย https:// หรือ http:// และไม่มีช่องว่าง";
    });
    setLinkErrors(invalidLinks);
    if (Object.keys(invalidLinks).length) {
      setError("กรุณาตรวจสอบลิงก์ปลายทางก่อนบันทึก");
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const url = editingAd
        ? `/api/advertisements/${editingAd.id}`
        : "/api/advertisements";
      const method = editingAd ? "PATCH" : "POST";

      const res = await authFetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...formData, linkUrls }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "บันทึกโฆษณาไม่สำเร็จ");
      }
      setDialogOpen(false);
      setError(null);
      fetchAds();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดในการบันทึก"
      );
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (ad: Advertisement) => {
    setBusyId(ad.id);
    try {
      const res = await authFetch(`/api/advertisements/${ad.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !ad.isActive }),
      });
      if (!res.ok) throw new Error("เปลี่ยนสถานะไม่สำเร็จ");
      fetchAds();
    } catch (err) {
      console.error(err);
      setError("เปลี่ยนสถานะโฆษณาไม่สำเร็จ");
    } finally {
      setBusyId(null);
    }
  };

  const handleOpenDeleteDialog = (ad: Advertisement) => {
    setDeletingAd(ad);
    setDeleteDialogOpen(true);
  };

  const handleCloseDeleteDialog = () => {
    setDeleteDialogOpen(false);
    setDeletingAd(null);
  };

  const handleConfirmDelete = async () => {
    if (!deletingAd) return;
    setBusyId(deletingAd.id);
    try {
      const res = await authFetch(`/api/advertisements/${deletingAd.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("ลบโฆษณาไม่สำเร็จ");
      fetchAds();
      handleCloseDeleteDialog();
    } catch (err) {
      console.error(err);
      setError("ลบโฆษณาไม่สำเร็จ");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <AdvertisementsLoading />;

  return (
    <div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-[1.75rem] leading-[1.75] font-bold text-[#f4f4f5] sm:text-[2.125rem]">
          จัดการโฆษณา
        </h1>
        <MaggaGlassButton
          tone="gold"
          icon={<Plus className="h-4 w-4" />}
          iconPosition="start"
          onClick={() => handleOpenDialog()}
          className="h-[44px] rounded-[10px] px-5"
        >
          <span className="md:hidden">เพิ่ม</span>
          <span className="hidden md:inline">สร้างโฆษณา</span>
        </MaggaGlassButton>
      </div>

      {error && !dialogOpen && (
        <Alert severity="error" className="mb-4">
          {error}
        </Alert>
      )}

      <div className="mb-4 flex min-h-[56px] flex-wrap items-center gap-3">
        <Tooltip title="รีเฟรชโฆษณาและสถิติ">
          <button
            type="button"
            aria-label="รีเฟรชโฆษณาและสถิติ"
            onClick={fetchAds}
            disabled={loading}
            className={cn(
              maggaIconButtonClass,
              "h-[44px] w-[44px] shrink-0 border border-white/[0.08] bg-[#1e1e22]"
            )}
          >
            {loading ? (
              <Spinner size={18} />
            ) : (
              <RefreshCw aria-hidden="true" className="h-4 w-4" />
            )}
          </button>
        </Tooltip>

        <div className="min-w-[200px] flex-1">
          <input
            type="text"
            aria-label="ค้นหาโฆษณา"
            placeholder="ค้นหาโฆษณา"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={cn(maggaInputClass, "min-h-[44px]")}
          />
        </div>

        <div className="w-full sm:w-[155px]">
          <select
            id="ad-status-filter"
            aria-label="สถานะ"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className={cn(maggaSelectClass, "min-h-[44px]")}
          >
            <option value="all">ทุกสถานะ</option>
            <option value="active">เปิดใช้งาน</option>
            <option value="draft">ฉบับร่าง</option>
          </select>
        </div>

        <div className="w-full sm:w-[155px]">
          <select
            id="ad-placement-filter"
            aria-label="ตำแหน่ง"
            value={placementFilter}
            onChange={(e) => setPlacementFilter(e.target.value)}
            className={cn(maggaSelectClass, "min-h-[44px]")}
          >
            <option value="all">ทุกตำแหน่ง</option>
            {PLACEMENTS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="w-full sm:w-[155px]">
          <select
            id="ad-device-filter"
            aria-label="อุปกรณ์"
            value={deviceFilter}
            onChange={(e) => setDeviceFilter(e.target.value)}
            className={cn(maggaSelectClass, "min-h-[44px]")}
          >
            <option value="all">ทุกอุปกรณ์</option>
            <option value="mobile">มือถือ</option>
            <option value="desktop">Desktop</option>
          </select>
        </div>
      </div>

      {/* Mobile: Card layout */}
      <div className="flex flex-col gap-3 md:hidden">
        {paginatedAds.map((ad) => (
          <div
            key={ad.id}
            className="overflow-hidden rounded-[10px] border border-white/[0.06] bg-[#1e1e22]"
          >
            <div className="flex gap-3 p-3">
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded">
                <Image
                  src={ad.imageUrl}
                  alt={ad.title}
                  fill
                  sizes="64px"
                  style={{ objectFit: "cover" }}
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="mb-1 truncate text-sm font-semibold text-[#f4f4f5]">
                  {ad.title}
                </p>
                <div className="mb-2 flex flex-wrap gap-1">
                  <Chip
                    label={
                      TYPES.find((t) => t.value === ad.type)?.label || ad.type
                    }
                    size="sm"
                    className="min-h-[22px] px-2 text-[0.72rem]"
                  />
                  <Chip
                    label={
                      PLACEMENTS.find((p) => p.value === ad.placement)?.label ||
                      ad.placement
                    }
                    tone="gold"
                    size="sm"
                    className="min-h-[22px] px-2 text-[0.72rem]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <ToggleSwitch
                    size="sm"
                    ariaLabel={`เปิดใช้งานโฆษณา ${ad.title}`}
                    checked={ad.isActive}
                    disabled={busyId === ad.id}
                    onChange={() => handleToggleActive(ad)}
                  />
                  <div className="flex items-center gap-0.5">
                    <Tooltip title="ทำสำเนา">
                      <button
                        type="button"
                        aria-label="ทำสำเนา"
                        onClick={() => handleDuplicate(ad)}
                        className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-[#f4f4f5]"
                      >
                        <Copy className="h-4 w-4" />
                      </button>
                    </Tooltip>
                    <button
                      type="button"
                      aria-label={`แก้ไขโฆษณา ${ad.title}`}
                      onClick={() => handleOpenDialog(ad)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-[#d97706]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`ลบโฆษณา ${ad.title}`}
                      onClick={() => handleOpenDeleteDialog(ad)}
                      className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#ef4444] transition hover:bg-red-500/15"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
                <p className="mt-1 text-xs text-[#a1a1aa]">
                  {ad.isActive ? "เปิดใช้งาน" : "ฉบับร่าง"} ·{" "}
                  {ad.targetDevice === "mobile"
                    ? "มือถือ"
                    : ad.targetDevice === "desktop"
                      ? "Desktop"
                      : "ทุกอุปกรณ์"}
                </p>
                <p className="text-xs text-[#a1a1aa]">
                  เห็น {(ad.impressions || 0).toLocaleString()} · คลิก{" "}
                  {(ad.clicks || 0).toLocaleString()} · CTR{" "}
                  {adCtr(ad.impressions || 0, ad.clicks || 0)}%
                </p>
              </div>
            </div>
          </div>
        ))}
        {filteredAds.length === 0 && (
          <div className="rounded-[10px] border border-white/[0.06] bg-[#1e1e22] py-16 text-center">
            <p className="font-bold text-[#a1a1aa]">ไม่พบโฆษณา</p>
          </div>
        )}
      </div>

      {/* Desktop: Table layout */}
      <div
        className={cn(
          dashboardTableContainerClass,
          "hidden min-h-[480px] overflow-x-auto md:block"
        )}
      >
        <table className="w-full min-w-[920px] table-fixed border-collapse [&_td]:[overflow-wrap:anywhere]">
          <colgroup>
            {advertisementsColumns.map((width, index) => (
              <col key={index} style={{ width }} />
            ))}
          </colgroup>
          <thead>
            <tr className="bg-white/[0.02]">
              <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                เฟรม
              </th>
              <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                ชื่อ
              </th>
              <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                ประเภท
              </th>
              <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                ตำแหน่ง
              </th>
              <th className={cn(dashboardTableHeadCellClass, "px-4 py-4")}>
                เปิดใช้งาน
              </th>
              <th
                className={cn(
                  dashboardTableHeadCellClass,
                  "px-4 py-4 text-right"
                )}
              >
                จัดการ
              </th>
            </tr>
          </thead>
          <tbody>
            {paginatedAds.map((ad) => (
              <tr key={ad.id} className={dashboardTableRowClass}>
                <td className="px-4 py-3">
                  <div className="relative h-[60px] w-[60px] overflow-hidden rounded">
                    <Image
                      src={ad.imageUrl}
                      alt={ad.title}
                      fill
                      sizes="60px"
                      style={{ objectFit: "cover" }}
                    />
                  </div>
                </td>
                <td className="px-4 py-3 text-sm font-medium text-[#f4f4f5]">
                  <div>{ad.title}</div>
                  <div className="text-xs text-[#a1a1aa]">
                    {ad.isActive ? "เปิดใช้งาน" : "ฉบับร่าง"} ·{" "}
                    {ad.targetDevice === "mobile"
                      ? "มือถือ"
                      : ad.targetDevice === "desktop"
                        ? "Desktop"
                        : "ทุกอุปกรณ์"}
                  </div>
                  <div className="text-xs text-[#a1a1aa]">
                    เห็น {(ad.impressions || 0).toLocaleString()} · คลิก{" "}
                    {(ad.clicks || 0).toLocaleString()} · CTR{" "}
                    {adCtr(ad.impressions || 0, ad.clicks || 0)}%
                  </div>
                </td>
                <td className="px-4 py-3">
                  <Chip
                    label={
                      TYPES.find((t) => t.value === ad.type)?.label || ad.type
                    }
                    size="sm"
                  />
                </td>
                <td className="px-4 py-3">
                  <Chip
                    label={
                      PLACEMENTS.find((p) => p.value === ad.placement)?.label ||
                      ad.placement
                    }
                    tone="gold"
                    size="sm"
                  />
                </td>
                <td className="px-4 py-3">
                  <ToggleSwitch
                    ariaLabel={`เปิดใช้งานโฆษณา ${ad.title}`}
                    checked={ad.isActive}
                    disabled={busyId === ad.id}
                    onChange={() => handleToggleActive(ad)}
                  />
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-1">
                    <Tooltip title="ทำสำเนา">
                      <button
                        type="button"
                        aria-label="ทำสำเนา"
                        onClick={() => handleDuplicate(ad)}
                        className={maggaIconButtonClass}
                      >
                        <Copy aria-hidden="true" className="h-4 w-4" />
                      </button>
                    </Tooltip>
                    <button
                      type="button"
                      aria-label={`แก้ไขโฆษณา ${ad.title}`}
                      onClick={() => handleOpenDialog(ad)}
                      className={cn(
                        maggaIconButtonClass,
                        "hover:text-[#d97706]"
                      )}
                    >
                      <Pencil aria-hidden="true" className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label={`ลบโฆษณา ${ad.title}`}
                      onClick={() => handleOpenDeleteDialog(ad)}
                      className={cn(
                        maggaIconButtonClass,
                        "hover:bg-red-500/10 hover:text-[#ef4444]"
                      )}
                    >
                      <Trash2 aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {filteredAds.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-[#a1a1aa]">
                  ไม่พบโฆษณา
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="mt-8 flex justify-center">
          <Pagination
            count={totalPages}
            page={page}
            onChange={(newPage) => setPage(newPage)}
          />
        </div>
      )}

      {/* Add/Edit Modal - Split Layout */}
      <Modal
        open={dialogOpen}
        onClose={handleCloseDialog}
        maxWidth="lg"
        disableBackdropClose={saving || uploading}
        title={
          <div className="flex flex-col gap-0.5">
            <span className="text-xs font-semibold tracking-[0.08em] text-[#f59e0b] uppercase">
              Ad Workspace
            </span>
            <span className="text-lg font-semibold text-[#f4f4f5] md:text-xl">
              {editingAd ? "แก้ไขโฆษณา" : "เพิ่มโฆษณาใหม่"}
            </span>
            <span className="text-xs font-medium text-[#a1a1aa]">
              จัดรูปภาพ ลิงก์ และตำแหน่งให้พร้อมใช้งานจากฟอร์มเดียว
            </span>
          </div>
        }
      >
        <div className="px-4 py-4 md:px-6 md:py-5">
          <div className="flex flex-col gap-5 md:flex-row">
            {/* Left: Form */}
            <div className="min-w-0 flex-1 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 md:p-5">
              <div className="mb-4">
                <h3 className="text-[0.95rem] font-semibold text-[#f4f4f5]">
                  รายละเอียดโฆษณา
                </h3>
                <p className="mt-0.5 text-xs font-medium text-[#a1a1aa]">
                  กำหนดชนิด ชื่อ ภาพปลายทาง และการวางตำแหน่งให้ชัดก่อนบันทึก
                </p>
              </div>

              {error && (
                <Alert severity="error" className="mb-4">
                  {error}
                </Alert>
              )}

              <div className="mb-4">
                <label htmlFor="ad-editor-type" className={maggaLabelClass}>
                  ประเภท
                </label>
                <select
                  id="ad-editor-type"
                  value={formData.type}
                  onChange={(e) =>
                    setFormData({ ...formData, type: e.target.value })
                  }
                  className={maggaSelectClass}
                >
                  {TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label htmlFor="ad-editor-title" className={maggaLabelClass}>
                  ชื่อโฆษณา
                </label>
                <input
                  id="ad-editor-title"
                  type="text"
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  className={maggaInputClass}
                />
                <p className="mt-1.5 text-[0.7rem] font-medium text-[#a1a1aa]">
                  ใช้สำหรับจัดการภายใน ผู้ใช้จะไม่เห็นข้อความนี้
                </p>
              </div>

              {/* File Upload */}
              <div className="mb-4">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  hidden
                  onChange={handleFileSelect}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className={cn(
                    "flex w-full cursor-pointer items-center justify-start gap-2.5 rounded-[10px] border border-dashed border-white/15 bg-white/[0.02] px-4 py-3.5 text-sm font-semibold transition hover:border-[#f59e0b]/50 hover:bg-[#f59e0b]/5 hover:text-[#f59e0b] disabled:cursor-not-allowed disabled:opacity-50",
                    formData.imageUrl ? "text-[#f59e0b]" : "text-[#d4d4d4]"
                  )}
                >
                  {uploading ? (
                    <Spinner size={18} />
                  ) : (
                    <CloudUpload className="h-5 w-5 shrink-0" />
                  )}
                  <span>
                    {uploading
                      ? "กำลังอัปโหลด..."
                      : formData.imageUrl
                        ? "เปลี่ยนรูป"
                        : "อัปโหลดรูป"}
                  </span>
                </button>
                {formData.imageUrl && (
                  <p className="mt-2 text-xs font-semibold text-[#10b981]">
                    ✓ อัปโหลดรูปเรียบร้อย
                  </p>
                )}
              </div>

              <fieldset className="m-0 mb-4 min-w-0 border-0 p-0">
                <legend className="mb-1 text-sm font-bold text-[#f4f4f5]">
                  ลิงก์ปลายทาง
                </legend>
                <p id="ad-links-help" className="mb-3 text-xs text-[#a1a1aa]">
                  สุ่มเลือก 1 ลิงก์เมื่อโหลดหน้า และใช้ลิงก์เดิมตลอดการเข้าชม
                  โดยแต่ละลิงก์มีโอกาสเท่ากัน เพิ่มได้สูงสุด 20 ลิงก์
                  หรือเว้นว่างเพื่อแสดงภาพอย่างเดียว
                </p>
                <div className="flex flex-col gap-3">
                  {formData.linkUrls.map((link, index) => (
                    <div
                      key={index}
                      className="flex min-w-0 items-start gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor={`ad-destination-${index + 1}`}
                          className={maggaLabelClass}
                        >
                          ลิงก์ปลายทาง {index + 1}
                        </label>
                        <input
                          id={`ad-destination-${index + 1}`}
                          name={`linkUrls[${index}]`}
                          type="url"
                          inputMode="url"
                          maxLength={2048}
                          value={link}
                          disabled={saving || uploading}
                          aria-invalid={Boolean(linkErrors[index])}
                          aria-describedby={
                            linkErrors[index]
                              ? `ad-destination-${index + 1}-helper-text ad-links-help`
                              : "ad-links-help"
                          }
                          onBlur={() =>
                            setLinkErrors((current) => ({
                              ...current,
                              [index]:
                                link.trim() && !normalizeAdvertisementLink(link)
                                  ? "ใช้ URL ที่ขึ้นต้นด้วย https:// หรือ http:// และไม่มีช่องว่าง"
                                  : "",
                            }))
                          }
                          onChange={(e) => {
                            setFormData((current) => ({
                              ...current,
                              linkUrls: current.linkUrls.map(
                                (value, position) =>
                                  position === index ? e.target.value : value
                              ),
                            }));
                            setLinkErrors((current) => ({
                              ...current,
                              [index]: "",
                            }));
                          }}
                          className={cn(
                            maggaInputClass,
                            linkErrors[index] &&
                              "border-[#ef4444] focus:border-[#ef4444] focus:ring-[#ef4444]/40"
                          )}
                        />
                        {linkErrors[index] && (
                          <p
                            id={`ad-destination-${index + 1}-helper-text`}
                            className="mt-1 text-xs text-[#f87171]"
                          >
                            {linkErrors[index]}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`ลบลิงก์ปลายทาง ${index + 1}`}
                        disabled={saving || uploading}
                        onClick={() => {
                          setFormData((current) => ({
                            ...current,
                            linkUrls:
                              current.linkUrls.length === 1
                                ? [""]
                                : current.linkUrls.filter(
                                    (_, position) => position !== index
                                  ),
                          }));
                          setLinkErrors({});
                        }}
                        className="mt-6 inline-flex h-[44px] w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-[10px] text-[#a1a1aa] transition hover:bg-white/[0.06] hover:text-[#f59e0b] focus-visible:ring-2 focus-visible:ring-[#f59e0b] disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={
                    saving ||
                    uploading ||
                    formData.linkUrls.length >= maxAdvertisementLinks
                  }
                  onClick={() =>
                    setFormData((current) => ({
                      ...current,
                      linkUrls: [...current.linkUrls, ""],
                    }))
                  }
                  className="mt-2 inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-[10px] px-2 text-sm font-semibold text-[#f59e0b] transition hover:bg-[#d97706]/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Plus className="h-4 w-4" />
                  <span>
                    เพิ่มลิงก์ ({formData.linkUrls.length}/
                    {maxAdvertisementLinks})
                  </span>
                </button>
              </fieldset>

              <div className="mb-4">
                <label htmlFor="ad-editor-content" className={maggaLabelClass}>
                  เนื้อหาเพิ่มเติม / หมายเหตุ
                </label>
                <textarea
                  id="ad-editor-content"
                  rows={2}
                  value={formData.content}
                  onChange={(e) =>
                    setFormData({ ...formData, content: e.target.value })
                  }
                  placeholder="เช่น เลขพร้อมเพย์ หรือคำอธิบาย"
                  className={maggaInputClass}
                />
              </div>

              <div className="mb-4">
                <label
                  htmlFor="ad-editor-placement"
                  className={maggaLabelClass}
                >
                  ตำแหน่ง
                </label>
                <select
                  id="ad-editor-placement"
                  value={formData.placement}
                  onChange={(e) =>
                    setFormData({ ...formData, placement: e.target.value })
                  }
                  className={maggaSelectClass}
                >
                  {PLACEMENTS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mb-4">
                <label htmlFor="ad-editor-device" className={maggaLabelClass}>
                  อุปกรณ์
                </label>
                <select
                  id="ad-editor-device"
                  value={formData.targetDevice}
                  disabled={saving}
                  onChange={(e) =>
                    setFormData((current) => ({
                      ...current,
                      targetDevice: e.target.value,
                    }))
                  }
                  className={maggaSelectClass}
                >
                  <option value="all">ทุกอุปกรณ์</option>
                  <option value="mobile">มือถือ</option>
                  <option value="desktop">Desktop</option>
                </select>
              </div>

              <div className="mt-2 flex items-center gap-3">
                <ToggleSwitch
                  ariaLabel="เปิดใช้งาน"
                  checked={formData.isActive}
                  disabled={saving}
                  onChange={(checked) =>
                    setFormData((current) => ({
                      ...current,
                      isActive: checked,
                    }))
                  }
                />
                <span className="text-sm font-medium text-[#f4f4f5]">
                  เปิดใช้งาน
                </span>
              </div>

              {formData.placement === "grid" && (
                <div className="mt-4">
                  <label
                    htmlFor="ad-editor-repeat"
                    className={maggaLabelClass}
                  >
                    ความถี่การแทรก
                  </label>
                  <input
                    id="ad-editor-repeat"
                    type="number"
                    min={1}
                    max={10}
                    value={formData.repeatCount}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        repeatCount: Math.max(
                          1,
                          parseInt(e.target.value) || 1
                        ),
                      })
                    }
                    className={maggaInputClass}
                  />
                  <p className="mt-1.5 text-[0.7rem] font-medium text-[#a1a1aa]">
                    จำนวนครั้งที่โฆษณานี้จะแทรกในกริดมังงะ (1-10)
                  </p>
                </div>
              )}
            </div>

            {/* Right: Preview */}
            <div className="w-full shrink-0 rounded-xl border border-white/[0.06] bg-white/[0.02] p-3.5 md:w-[320px] md:p-5">
              <h3 className="mb-1 text-[0.95rem] font-semibold text-[#f4f4f5]">
                ตัวอย่างตำแหน่ง
              </h3>
              <p className="mb-3.5 text-xs font-medium text-[#a1a1aa]">
                ดูจังหวะการวางคร่าวๆ ก่อนสร้างจริง
                เพื่อเช็กสัดส่วนและพื้นที่ใช้งาน
              </p>
              <PlacementPreview
                placement={formData.placement}
                imageUrl={previewUrl || undefined}
                title={formData.title || undefined}
              />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-white/[0.06] bg-white/[0.015] px-5 py-4">
          <button
            type="button"
            onClick={handleCloseDialog}
            disabled={uploading || saving}
            className={maggaGhostBtnClass}
          >
            ยกเลิก
          </button>
          <MaggaGlassButton
            tone="gold"
            onClick={handleSubmit}
            disabled={uploading || saving}
            className="rounded-[10px] px-6"
          >
            {saving
              ? "กำลังบันทึก..."
              : formData.isActive
                ? "บันทึกและเปิดใช้งาน"
                : "บันทึกฉบับร่าง"}
          </MaggaGlassButton>
        </div>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        open={deleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        maxWidth="xs"
        title="ยืนยันการลบ"
      >
        <div className="px-5 py-4">
          <p className="font-semibold text-[#d4d4d4]">
            ยืนยันว่าจะลบ &quot;{deletingAd?.title}&quot; ใช่หรือไม่
          </p>
          <p className="mt-3 text-xs font-bold text-[#ef4444]">
            การกระทำนี้ยกเลิกไม่ได้
          </p>
        </div>
        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.06] bg-black/20 px-5 py-4">
          <button
            type="button"
            onClick={handleCloseDeleteDialog}
            className={maggaGhostBtnClass}
          >
            ยกเลิก
          </button>
          <MaggaGlassButton
            tone="danger"
            onClick={handleConfirmDelete}
            disabled={busyId === deletingAd?.id}
            className="rounded-[10px] px-5"
          >
            ลบ
          </MaggaGlassButton>
        </div>
      </Modal>
    </div>
  );
}
