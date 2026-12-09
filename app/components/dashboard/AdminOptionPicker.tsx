"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, X } from "lucide-react";
import { Alert, Chip, Spinner } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

type Option = { id: string; name: string };

export default function AdminOptionPicker({
  kind,
  label,
  values,
  onChange,
  multiple = false,
}: {
  kind: "authors" | "categories" | "tags";
  label: string;
  values: Option[];
  onChange: (options: Option[]) => void;
  multiple?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [options, setOptions] = useState<Option[]>([]);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const idPrefix = useId();
  const ids = values.map((v) => v.id).join(",");

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError(false);
      const params = new URLSearchParams({ kind, search, selected: ids });
      void fetch(`/api/admin/catalog-options?${params}`, {
        signal: controller.signal,
        cache: "no-store",
      })
        .then(async (response) => {
          if (!response.ok) throw Error();
          const data = await response.json();
          if (!controller.signal.aborted) {
            setOptions(data.items ?? []);
            setActiveIndex(-1);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) setError(true);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 350);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, kind, search, ids, retry]);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  const isSelected = (option: Option) => values.some((v) => v.id === option.id);

  const selectOption = (option: Option) => {
    if (multiple) {
      if (isSelected(option)) {
        onChange(values.filter((v) => v.id !== option.id));
      } else {
        onChange([...values, option]);
      }
      setSearch("");
      inputRef.current?.focus();
    } else {
      onChange([option]);
      setSearch("");
      setOpen(false);
    }
  };

  const singleValue = !multiple ? values[0] ?? null : null;
  const inputValue = open ? search : singleValue?.name ?? search;

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={`${idPrefix}-input`}
        className="mb-1 block text-xs font-semibold text-[#a1a1aa]"
      >
        {label}
      </label>

      <div
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
        className={cn(
          "flex min-h-[42px] w-full flex-wrap items-center gap-1.5 rounded-[10px] border bg-[#17181c] px-3 py-1.5 text-sm text-[#f4f4f5] transition",
          open
            ? "border-[#d97706] ring-1 ring-[#d97706]/40"
            : "border-white/[0.08] hover:border-white/[0.14]"
        )}
      >
        {multiple &&
          values.map((item) => (
            <Chip
              key={item.id}
              label={item.name}
              tone="gold"
              size="sm"
              onDelete={() =>
                onChange(values.filter((value) => value.id !== item.id))
              }
            />
          ))}

        <input
          ref={inputRef}
          id={`${idPrefix}-input`}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${idPrefix}-listbox`}
          aria-autocomplete="list"
          value={inputValue}
          placeholder={
            multiple && values.length > 0 ? "ค้นหาเพิ่มเติม..." : `เลือก${label}`
          }
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setSearch(event.target.value);
            if (!open) setOpen(true);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              if (!open) setOpen(true);
              else if (options.length > 0) {
                setActiveIndex((prev) => (prev + 1) % options.length);
              }
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              if (options.length > 0) {
                setActiveIndex(
                  (prev) => (prev - 1 + options.length) % options.length
                );
              }
            } else if (event.key === "Enter" && open && activeIndex >= 0) {
              event.preventDefault();
              const chosen = options[activeIndex];
              if (chosen) selectOption(chosen);
            } else if (event.key === "Escape") {
              setOpen(false);
            }
          }}
          className="min-w-[120px] flex-1 bg-transparent py-1 text-sm text-[#f4f4f5] placeholder:text-[#71717a] outline-none"
        />

        <div className="ml-auto flex items-center gap-1">
          {values.length > 0 && (
            <button
              type="button"
              aria-label={`ล้าง${label}`}
              onClick={(event) => {
                event.stopPropagation();
                onChange([]);
                setSearch("");
              }}
              className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-[#f4f4f5]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label={open ? "ปิดรายการตัวเลือก" : "เปิดรายการตัวเลือก"}
            onClick={(event) => {
              event.stopPropagation();
              setOpen((prev) => !prev);
            }}
            className="inline-flex h-6 w-6 cursor-pointer items-center justify-center rounded-md text-[#a1a1aa] transition hover:text-[#f4f4f5]"
          >
            <ChevronDown
              className={cn(
                "h-4 w-4 transition-transform duration-150",
                open && "rotate-180"
              )}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {open && (
        <ul
          id={`${idPrefix}-listbox`}
          role="listbox"
          aria-multiselectable={multiple || undefined}
          className="absolute z-50 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-white/[0.1] bg-[#1e1e22] p-1 shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
        >
          {loading ? (
            <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-[#a1a1aa]">
              <Spinner size={16} />
              กำลังค้นหา…
            </li>
          ) : options.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-[#71717a]">ไม่พบรายการ</li>
          ) : (
            options.map((option, index) => {
              const selected = isSelected(option);
              return (
                <li
                  key={option.id}
                  role="option"
                  aria-selected={selected}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    selectOption(option);
                  }}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={cn(
                    "flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm transition",
                    index === activeIndex
                      ? "bg-white/[0.08] text-[#f4f4f5]"
                      : "text-[#f4f4f5] hover:bg-white/[0.06]",
                    selected && "text-[#f59e0b]"
                  )}
                >
                  <span className="truncate">{option.name}</span>
                  {selected && (
                    <Check
                      className="h-4 w-4 shrink-0 text-[#f59e0b]"
                      aria-hidden="true"
                    />
                  )}
                </li>
              );
            })
          )}
        </ul>
      )}

      {error && (
        <Alert
          severity="error"
          className="mt-2 items-center"
          action={
            <button
              type="button"
              onClick={() => setRetry((v) => v + 1)}
              className="cursor-pointer rounded-md px-2.5 py-1 text-xs font-semibold text-red-200 transition hover:bg-red-500/20"
            >
              ลองใหม่
            </button>
          }
        >
          โหลดตัวเลือกไม่ได้
        </Alert>
      )}
    </div>
  );
}
