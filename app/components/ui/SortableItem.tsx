"use client";

import type { CSSProperties, SyntheticEvent } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ArrowDown, ArrowUp, Eye, GripVertical, Trash2 } from "lucide-react";
import { Tooltip } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

type SortableItemProps = {
  id: string;
  preview?: string;
  src?: string;
  index?: number;
  onRemove: () => void;
  onMove?: (index: number) => void;
  total?: number;
  onPreview?: () => void;
};

export function SortableItem({
  id,
  preview,
  src,
  index,
  onRemove,
  onMove,
  total,
  onPreview,
}: SortableItemProps) {
  const imageUrl = src || preview || "";
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  const style: CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.72 : 1,
    zIndex: isDragging ? 3 : "auto",
  };

  const stopEvent = (event: SyntheticEvent) => {
    event.stopPropagation();
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative flex w-full max-w-[240px] flex-col justify-self-center overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#26262c] touch-pan-y select-none",
        isDragging && "shadow-[0_8px_24px_-4px_rgba(0,0,0,0.5)]"
      )}
    >
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#141416]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageUrl}
          loading="lazy"
          alt={`Page ${typeof index === "number" ? index + 1 : ""}`}
          className="pointer-events-none block h-full w-full object-contain"
        />

        {onPreview ? (
          <button
            type="button"
            aria-label={`Preview page ${typeof index === "number" ? index + 1 : ""}`}
            onClick={(event) => {
              stopEvent(event);
              onPreview();
            }}
            onPointerDown={stopEvent}
            className="absolute top-1.5 right-1.5 inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#1e1e22]/90 text-[#f4f4f5] transition hover:bg-[#26262c]"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}

        <button
          type="button"
          aria-label={`Remove page ${typeof index === "number" ? index + 1 : ""}`}
          onClick={(event) => {
            stopEvent(event);
            onRemove();
          }}
          onPointerDown={stopEvent}
          className="absolute top-1.5 left-1.5 inline-flex h-[44px] w-[44px] cursor-pointer items-center justify-center rounded-full border border-white/[0.08] bg-[#1e1e22]/90 text-[#f4f4f5] transition hover:bg-[#ef4444]"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex min-h-[44px] items-center border-t border-white/[0.08]">
        <Tooltip title="ลากเพื่อจัดลำดับ">
          <button
            type="button"
            {...attributes}
            {...listeners}
            aria-label={`ลากย้ายหน้า ${(index ?? 0) + 1}`}
            className={cn(
              "inline-flex h-[44px] w-[44px] shrink-0 touch-none items-center justify-center text-[#a1a1aa] transition hover:bg-white/[0.06] hover:text-[#f4f4f5]",
              isDragging ? "cursor-grabbing" : "cursor-grab"
            )}
          >
            <GripVertical className="h-4 w-4" aria-hidden="true" />
          </button>
        </Tooltip>

        {onMove && typeof index === "number" && total ? (
          <>
            <Tooltip title="เลขหน้า · กด Enter เพื่อย้าย" className="min-w-0 flex-1">
              <input
                type="number"
                defaultValue={index + 1}
                key={index}
                min={1}
                max={total}
                aria-label={`ย้ายหน้า ${index + 1} ไปหน้า`}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    const target = event.currentTarget as HTMLInputElement & {
                      querySelector?: (
                        selector: string
                      ) => { value?: string } | null;
                    };
                    const rawValue =
                      target.value ?? target.querySelector?.("input")?.value;
                    const next = Number(rawValue);
                    if (
                      Number.isSafeInteger(next) &&
                      next >= 1 &&
                      next <= total
                    ) {
                      onMove(next - 1);
                    }
                  }
                }}
                className="h-[44px] w-full min-w-0 bg-transparent p-1 text-center text-[0.85rem] font-bold text-[#f4f4f5] outline-none transition focus:bg-[#d97706]/15 focus:shadow-[inset_0_0_0_1px_#d97706]"
              />
            </Tooltip>
            <button
              type="button"
              aria-label={`ย้ายหน้า ${index + 1} ขึ้น`}
              disabled={index === 0}
              onClick={() => onMove(index - 1)}
              className="inline-flex h-[44px] w-[40px] shrink-0 cursor-pointer items-center justify-center text-[#a1a1aa] transition hover:bg-white/[0.06] hover:text-[#f4f4f5] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ArrowUp className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label={`ย้ายหน้า ${index + 1} ลง`}
              disabled={index === total - 1}
              onClick={() => onMove(index + 1)}
              className="inline-flex h-[44px] w-[40px] shrink-0 cursor-pointer items-center justify-center text-[#a1a1aa] transition hover:bg-white/[0.06] hover:text-[#f4f4f5] disabled:cursor-not-allowed disabled:opacity-30"
            >
              <ArrowDown className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}
