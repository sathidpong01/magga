"use client";

import { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronUp,
  CloudUpload,
  FileText,
  RefreshCw,
} from "lucide-react";
import { Portal, ProgressBar, Tooltip } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

export type UploadFileStatus = {
  id: string;
  name: string;
  size: number;
  progress: number;
  status: "pending" | "uploading" | "completed" | "error";
  error?: string;
};

type UploadProgressProps = {
  files: UploadFileStatus[];
  onCancel?: (id: string) => void;
  onRetry?: (id: string) => void;
};

export default function UploadProgress({
  files,
  onRetry,
}: UploadProgressProps) {
  const [expanded, setExpanded] = useState(true);

  const uploadingCount = files.filter(
    (f) => f.status === "uploading" || f.status === "pending"
  ).length;
  const completedCount = files.filter((f) => f.status === "completed").length;
  const errorCount = files.filter((f) => f.status === "error").length;

  if (files.length === 0) return null;

  const totalProgress =
    files.reduce((acc, curr) => acc + curr.progress, 0) / files.length;

  return (
    <Portal>
      <div className="fixed right-6 bottom-6 z-[1300] flex w-[360px] max-w-[calc(100vw-48px)] flex-col items-end">
        <div className="w-full overflow-hidden rounded-xl border border-white/[0.08] bg-[#1e1e22] text-[#f4f4f5] shadow-2xl transition-all duration-300">
          {/* Header */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setExpanded((prev) => !prev)}
            onKeyDown={(event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                setExpanded((prev) => !prev);
              }
            }}
            className="flex cursor-pointer items-center justify-between bg-white/[0.02] p-4 transition hover:bg-white/[0.05]"
          >
            <div className="flex items-center gap-3.5">
              <CircularProgressWithLabel value={totalProgress} />
              <div>
                <p className="text-sm font-semibold text-[#f4f4f5]">
                  {uploadingCount > 0
                    ? "Uploading files..."
                    : errorCount > 0
                      ? "Upload Failed"
                      : "Upload Complete"}
                </p>
                <p className="text-xs text-[#a1a1aa]">
                  {completedCount} / {files.length} completed
                  {errorCount > 0 && ` • ${errorCount} failed`}
                </p>
              </div>
            </div>
            <button
              type="button"
              aria-label={
                expanded ? "Collapse upload list" : "Expand upload list"
              }
              onClick={(event) => {
                event.stopPropagation();
                setExpanded((prev) => !prev);
              }}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-[#f4f4f5]"
            >
              <ChevronUp
                className={cn(
                  "h-4 w-4 transition-transform duration-200",
                  expanded ? "rotate-180" : "rotate-0"
                )}
                aria-hidden="true"
              />
            </button>
          </div>

          {/* Expanded File List */}
          {expanded && (
            <div className="max-h-[300px] overflow-y-auto px-4 pb-4">
              <div className="mt-3 flex flex-col gap-3">
                {files.map((file) => (
                  <div key={file.id} className="flex items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-[#d97706]">
                      <FileText className="h-4 w-4" aria-hidden="true" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center justify-between gap-2">
                        <span className="truncate text-[0.85rem] text-[#f4f4f5]">
                          {file.name}
                        </span>
                        {file.status === "completed" ? (
                          <CheckCircle2
                            className="h-4 w-4 shrink-0 text-[#10b981]"
                            aria-hidden="true"
                          />
                        ) : file.status === "error" ? (
                          <div className="flex shrink-0 items-center gap-1.5">
                            <Tooltip
                              title={
                                file.error || "เกิดข้อผิดพลาดในการอัปโหลด"
                              }
                            >
                              <AlertCircle
                                className="h-4 w-4 text-[#ef4444]"
                                aria-hidden="true"
                              />
                            </Tooltip>
                            {onRetry && (
                              <button
                                type="button"
                                aria-label={`Retry upload for ${file.name}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  onRetry(file.id);
                                }}
                                className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded text-[#d97706] transition hover:bg-[#d97706]/15"
                              >
                                <RefreshCw
                                  className="h-3.5 w-3.5"
                                  aria-hidden="true"
                                />
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="shrink-0 text-xs text-[#a1a1aa] tabular-nums">
                            {Math.round(file.progress)}%
                          </span>
                        )}
                      </div>

                      <ProgressBar
                        value={file.progress}
                        className="h-1"
                        barClassName={cn(
                          file.status === "error"
                            ? "bg-[#ef4444]"
                            : file.status === "completed"
                              ? "bg-[#10b981]"
                              : "bg-[#d97706]"
                        )}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Portal>
  );
}

function CircularProgressWithLabel({ value }: { value: number }) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = 13;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center">
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx="16"
          cy="16"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.1)"
          strokeWidth="3"
        />
        <circle
          cx="16"
          cy="16"
          r={radius}
          fill="none"
          stroke="#d97706"
          strokeWidth="3"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-[stroke-dashoffset] duration-300 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <CloudUpload className="h-3.5 w-3.5 text-[#a1a1aa]" aria-hidden="true" />
      </div>
    </div>
  );
}
