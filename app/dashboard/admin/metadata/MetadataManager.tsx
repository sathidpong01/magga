"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Trash2 } from "lucide-react";
import { authFetch } from "@/lib/auth-fetch";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { cn } from "@/lib/cn";
import {
  Alert,
  MaggaGlassButton,
  Modal,
  Skeleton,
  maggaGhostBtnClass,
  maggaIconButtonClass,
  maggaInputClass,
  maggaLabelClass,
} from "@/app/components/ui/primitives";

type Item = { id: string; name: string };
type MetadataTab = "categories" | "tags";

const METADATA_TABS = [
  { value: "categories" as const, label: "หมวดหมู่" },
  { value: "tags" as const, label: "แท็ก" },
];

export default function MetadataManager({
  initialCategories,
  initialTags,
  initialTab = 0,
  loading = false,
  loadingCount = 20,
}: {
  initialCategories: Item[];
  initialTags: Item[];
  initialTab?: number;
  loading?: boolean;
  loadingCount?: number;
}) {
  const router = useRouter();
  const params = useSearchParams();
  const [items, setItems] = useState(
    initialTab === 0 ? initialCategories : initialTags
  );
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Item | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const kind: MetadataTab = initialTab === 0 ? "categories" : "tags";

  useEffect(
    () => setItems(initialTab === 0 ? initialCategories : initialTags),
    [initialCategories, initialTags, initialTab]
  );

  useEffect(() => {
    if (adding && !removing) {
      queueMicrotask(() => inputRef.current?.focus({ preventScroll: true }));
    }
  }, [adding, removing]);

  async function save(remove?: Item) {
    if (lock.current || (!remove && !name.trim())) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      const response = await authFetch(
        `/api/${kind}${remove ? `/${remove.id}` : ""}`,
        {
          method: remove ? "DELETE" : "POST",
          ...(!remove
            ? {
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name: name.trim() }),
              }
            : {}),
        }
      );
      if (!response.ok) {
        const data = await response.json();
        throw Error(data.error || "บันทึกไม่ได้");
      }
      setAdding(false);
      setRemoving(null);
      setName("");
      router.refresh();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "บันทึกไม่ได้");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div data-admin-list-ready={loading ? undefined : true} aria-busy={loading}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className={cn(loading && "pointer-events-none opacity-60")}>
          <GlassTabs<MetadataTab>
            aria-label="ประเภทเมตาดาต้า"
            value={kind}
            highlightClassName="bg-[#d97706]"
            options={METADATA_TABS}
            onValueChange={(value) => {
              if (loading) return;
              const next = new URLSearchParams(params.toString());
              next.set("tab", value);
              next.delete("page");
              next.delete("search");
              router.push(`/dashboard/admin/metadata?${next}`, {
                scroll: false,
              });
            }}
          />
        </div>
        <MaggaGlassButton
          tone="gold"
          disabled={loading}
          onClick={() => {
            setError("");
            setAdding(true);
          }}
          className="rounded-[10px]"
        >
          เพิ่ม{initialTab === 0 ? "หมวดหมู่" : "แท็ก"}
        </MaggaGlassButton>
      </div>

      {!loading && !items.length && (
        <p className="py-6 text-sm text-[#a1a1aa]">ไม่พบรายการในตัวกรองนี้</p>
      )}

      <div className="grid min-h-[200px] grid-cols-1 content-start gap-2 md:grid-cols-2">
        {loading &&
          Array.from({ length: loadingCount }, (_, index) => (
            <div
              key={index}
              className="flex min-h-[60px] items-center gap-2 rounded-lg border border-white/[0.06] bg-[#1e1e22] p-2.5"
            >
              <Skeleton
                variant="rounded"
                width="70%"
                height={24}
                className="flex-1"
              />
              <Skeleton variant="rounded" width={44} height={44} />
            </div>
          ))}
        {items.map((item) => (
          <div
            key={item.id}
            className="flex min-h-[60px] items-center gap-2 rounded-lg border border-white/[0.06] bg-[#1e1e22] px-3 py-2 transition hover:border-white/[0.12]"
          >
            <span className="min-w-0 flex-1 text-sm font-medium text-[#f4f4f5] [overflow-wrap:anywhere]">
              {item.name}
            </span>
            <button
              type="button"
              aria-label={`ลบ ${item.name}`}
              onClick={() => {
                setError("");
                setRemoving(item);
              }}
              className={cn(
                maggaIconButtonClass,
                "hover:bg-red-500/10 hover:text-[#ef4444]"
              )}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>

      <Modal
        open={adding || Boolean(removing)}
        onClose={() => {
          if (!busy) {
            setAdding(false);
            setRemoving(null);
          }
        }}
        disableBackdropClose={busy}
        maxWidth="sm"
        title={removing ? `ลบ ${removing.name}` : "เพิ่มรายการ"}
      >
        <div className="px-5 py-4">
          {error && (
            <Alert severity="error" className="mb-3">
              {error}
            </Alert>
          )}
          {removing ? (
            <p className="text-sm text-[#f4f4f5]">
              ยืนยันลบรายการนี้และนำออกจากผลงานที่ใช้อยู่
            </p>
          ) : (
            <div>
              <label htmlFor="metadata-name" className={maggaLabelClass}>
                ชื่อ
              </label>
              <input
                ref={inputRef}
                id="metadata-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && name.trim() && !busy) {
                    e.preventDefault();
                    void save();
                  }
                }}
                disabled={busy}
                className={maggaInputClass}
              />
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.06] px-5 py-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setAdding(false);
              setRemoving(null);
            }}
            className={maggaGhostBtnClass}
          >
            ยกเลิก
          </button>
          <MaggaGlassButton
            tone={removing ? "danger" : "gold"}
            disabled={busy || (!removing && !name.trim())}
            onClick={() => void save(removing ?? undefined)}
            className="rounded-[10px]"
          >
            {busy ? "กำลังบันทึก…" : removing ? "ยืนยันลบ" : "เพิ่ม"}
          </MaggaGlassButton>
        </div>
      </Modal>
    </div>
  );
}
