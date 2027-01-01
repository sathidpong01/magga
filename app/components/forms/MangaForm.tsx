"use client";

import {
  useEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ComponentProps,
  type FormEvent,
  type ReactNode,
  type WheelEvent,
} from "react";
import { useRouter } from "next/navigation";
import type { InferSelectModel } from "drizzle-orm";
import type {
  categories,
  tags,
  manga as mangaTable,
  authors,
} from "@/db/schema";
import {
  Check,
  ChevronDown,
  ImagePlus,
  Plus,
  Trash2,
  Upload,
  Wand2,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import NotificationModal from "@/app/components/modals/NotificationModal";
import CacheRefreshNotice from "@/app/components/dashboard/CacheRefreshNotice";
import { useCatalogOptions } from "@/app/components/dashboard/useCatalogOptions";
import { useDashboardReturn } from "@/app/components/dashboard/DashboardListMemory";
import { useUnsavedWork } from "@/app/components/dashboard/useUnsavedWork";
import { SortableItem } from "@/app/components/ui/SortableItem";
import UploadProgress, {
  UploadFileStatus,
} from "@/app/components/ui/UploadProgress";
import {
  Alert,
  Chip,
  MaggaGlassActionButton,
  Portal,
  Spinner,
  Tooltip,
} from "@/app/components/ui/primitives";
import { authFetch } from "@/lib/auth-fetch";
import { authorProposalSchema, generateMangaSlug, mangaSlug, submissionDailyLimit, submissionPageLimit, type AuthorProposal } from "@/lib/submission-input";
import { cn } from "@/lib/cn";
import { normalizeMangaPages } from "@/lib/manga-pages";
import { DraftFileUploader } from "@/lib/storage/client-upload";
import { enrichUnchangedItem } from "@/lib/form-metadata";
import {
  DashboardPageHeader,
  DashboardSectionTitle,
  DashboardSurface,
  dashboardGhostButtonClass,
  dashboardInsetSurfaceClass,
  dashboardPrimaryButtonClass,
  dashboardSecondaryButtonClass,
  dashboardTextFieldClass,
} from "@/app/components/dashboard/system";
import {
  fromLocalPublicationInput,
  toLocalPublicationInput,
} from "@/lib/publication-time";
import {
  MANGA_IMAGE_ACCEPT,
  mangaImageSelectionError,
} from "@/lib/manga-upload-policy";

// DnD Kit Imports
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  rectSortingStrategy,
} from "@dnd-kit/sortable";

type Category = InferSelectModel<typeof categories>;
type Tag = InferSelectModel<typeof tags>;
type Manga = InferSelectModel<typeof mangaTable>;
type Author = InferSelectModel<typeof authors>;

type MangaFormProps = {
  manga?: Pick<Manga, "id" | "title" | "slug" | "description" | "coverImage" | "categoryId" | "pages"> &
    Partial<Manga> &
    { tags: Tag[]; author?: Author | null; authorProposal?: AuthorProposal | null };
  mode: "admin" | "submission";
};

type PageItem = {
  id: string;
  preview: string;
} & ({ type: "url"; content: string } | { type: "file"; content: File });

type InputChangeReason =
  | "input"
  | "clear"
  | "selectOption"
  | "reset"
  | "blur"
  | "removeOption";

function createFileItem(file: File): PageItem {
  return {
    id: crypto.randomUUID(),
    type: "file",
    content: file,
    preview: URL.createObjectURL(file),
  };
}

function FormRoot({
  component: _component,
  ...props
}: { component: "form" } & ComponentProps<"form">) {
  return <form {...props} />;
}

function ActionButton({
  startIcon,
  children,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  startIcon?: ReactNode;
}) {
  return (
    <button className={className} {...props}>
      {startIcon ? (
        <span className="inline-flex shrink-0 items-center">{startIcon}</span>
      ) : null}
      {children}
    </button>
  );
}

function MangaDialog({
  open,
  onClose,
  onExited,
  fullScreen = false,
  maxWidth = "sm",
  "aria-labelledby": ariaLabelledBy,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onExited?: () => void;
  fullScreen?: boolean;
  maxWidth?: "sm" | "md";
  "aria-labelledby"?: string;
  children: ReactNode;
}) {
  const wasOpen = useRef(open);

  useEffect(() => {
    if (wasOpen.current && !open) {
      onExited?.();
    }
    wasOpen.current = open;
  }, [open, onExited]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  if (!open) return null;

  if (fullScreen) {
    return (
      <Portal>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={ariaLabelledBy}
          className="fixed inset-0 z-[1400] overflow-hidden bg-black/82 text-[#f4f4f5] backdrop-blur-xs animate-fade-in"
        >
          {children}
        </div>
      </Portal>
    );
  }

  return (
    <Portal>
      <div
        role="presentation"
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) onClose();
        }}
        className="fixed inset-0 z-[1350] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm animate-fade-in"
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={ariaLabelledBy}
          className={cn(
            "relative flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-[14px] border border-white/[0.08] bg-[#1e1e22] text-[#f4f4f5] shadow-2xl",
            maxWidth === "sm" ? "max-w-[540px]" : "max-w-[720px]"
          )}
        >
          {children}
        </div>
      </div>
    </Portal>
  );
}

type ComboboxOption = { id: string; name: string };

function MetadataCombobox<T extends ComboboxOption>({
  id,
  label,
  placeholder,
  options,
  multiple = false,
  value,
  selectedValues = [],
  loading = false,
  loadingText = "กำลังโหลดตัวเลือก...",
  noOptionsText = "ไม่มีตัวเลือก",
  errorText,
  onSelectSingle,
  onSelectMultiple,
  onCreate,
  onInputChange,
}: {
  id: string;
  label: string;
  placeholder?: string;
  options: T[];
  multiple?: boolean;
  value?: T | null;
  selectedValues?: T[];
  loading?: boolean;
  loadingText?: string;
  noOptionsText?: string;
  errorText?: string;
  onSelectSingle?: (option: T | null) => void;
  onSelectMultiple?: (options: T[]) => void;
  onCreate?: (name: string) => void;
  onInputChange?: (
    event: null,
    value: string,
    reason: InputChangeReason
  ) => void;
}) {
  const [open, setOpen] = useState(false);
  const [inputText, setInputText] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onOutside = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
        setInputText("");
        onInputChange?.(null, "", "blur");
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open, onInputChange]);

  const trimmed = inputText.trim();
  const filtered = options.filter((opt) =>
    opt.name.toLowerCase().includes(trimmed.toLowerCase())
  );
  const exactExists = options.some(
    (opt) => opt.name.toLowerCase() === trimmed.toLowerCase()
  );
  const showCreate = Boolean(onCreate && trimmed !== "" && !exactExists && !loading);

  const listItems: Array<
    { kind: "option"; option: T } | { kind: "create"; name: string }
  > = [
    ...filtered.map((option) => ({ kind: "option" as const, option })),
    ...(showCreate ? [{ kind: "create" as const, name: trimmed }] : []),
  ];

  const isSelected = (opt: T) =>
    multiple
      ? selectedValues.some((s) => s.id === opt.id)
      : value?.id === opt.id;

  const commitItem = (item: (typeof listItems)[number]) => {
    if (item.kind === "create") {
      onCreate?.(item.name);
      setInputText("");
      onInputChange?.(null, "", "selectOption");
      if (!multiple) setOpen(false);
      return;
    }

    if (multiple) {
      const exists = selectedValues.some((s) => s.id === item.option.id);
      const next = exists
        ? selectedValues.filter((s) => s.id !== item.option.id)
        : [...selectedValues, item.option];
      onSelectMultiple?.(next);
      setInputText("");
      onInputChange?.(null, "", "selectOption");
      inputRef.current?.focus();
    } else {
      onSelectSingle?.(item.option);
      setInputText("");
      onInputChange?.(null, "", "selectOption");
      setOpen(false);
    }
  };

  const displayInputValue = open ? inputText : multiple ? inputText : value?.name ?? "";

  return (
    <div ref={containerRef} className="relative">
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold text-[#a1a1aa]"
      >
        {label}
      </label>

      <div
        onClick={() => {
          setOpen(true);
          inputRef.current?.focus();
        }}
        className={cn(
          "flex min-h-[52px] w-full flex-wrap items-center gap-1.5 rounded-[10px] border bg-[#17181c] px-3.5 py-2 text-sm text-[#f4f4f5] transition",
          errorText
            ? "border-[#ef4444]"
            : open
              ? "border-[#d97706] ring-1 ring-[#d97706]/40"
              : "border-white/[0.08] hover:border-white/[0.14]"
        )}
      >
        {multiple &&
          selectedValues.map((item) => (
            <Chip
              key={item.id}
              label={item.name}
              tone="gold"
              size="sm"
              onDelete={() => {
                onSelectMultiple?.(
                  selectedValues.filter((tag) => tag.id !== item.id)
                );
                onInputChange?.(null, "", "removeOption");
              }}
            />
          ))}

        <input
          ref={inputRef}
          id={id}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-listbox`}
          aria-autocomplete="list"
          value={displayInputValue}
          placeholder={
            multiple && selectedValues.length > 0 ? "" : placeholder
          }
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            const val = event.target.value;
            setInputText(val);
            setActiveIndex(0);
            if (!open) setOpen(true);
            onInputChange?.(null, val, "input");
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              if (!open) setOpen(true);
              else if (listItems.length > 0) {
                setActiveIndex((prev) => (prev + 1) % listItems.length);
              }
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              if (listItems.length > 0) {
                setActiveIndex(
                  (prev) => (prev - 1 + listItems.length) % listItems.length
                );
              }
            } else if (event.key === "Enter" && open) {
              event.preventDefault();
              if (activeIndex >= 0 && listItems[activeIndex]) {
                commitItem(listItems[activeIndex]);
              } else if (showCreate) {
                commitItem({ kind: "create", name: trimmed });
              }
            } else if (event.key === "Escape") {
              setOpen(false);
              setInputText("");
              onInputChange?.(null, "", "reset");
            }
          }}
          className="min-w-[100px] flex-1 bg-transparent py-1 text-sm text-[#f4f4f5] placeholder:text-[#71717a] outline-none"
        />

        <div className="ml-auto flex shrink-0 items-center gap-1">
          {((!multiple && value) ||
            (multiple && selectedValues.length > 0) ||
            inputText) && (
            <button
              type="button"
              aria-label={`ล้าง${label}`}
              onClick={(event) => {
                event.stopPropagation();
                setInputText("");
                if (multiple) onSelectMultiple?.([]);
                else onSelectSingle?.(null);
                onInputChange?.(null, "", "clear");
              }}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-[#f4f4f5]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label={open ? `ปิดรายการ${label}` : `เปิดรายการ${label}`}
            onClick={(event) => {
              event.stopPropagation();
              setOpen((prev) => !prev);
            }}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:text-[#f4f4f5]"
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

      {errorText && (
        <p role="alert" className="mt-1 text-xs text-[#f87171]">
          {errorText}
        </p>
      )}

      {open && (
        <ul
          id={`${id}-listbox`}
          role="listbox"
          aria-multiselectable={multiple || undefined}
          className="absolute z-50 mt-1.5 max-h-60 w-full overflow-y-auto rounded-xl border border-white/[0.1] bg-[#1e1e22] p-1 shadow-[0_12px_32px_rgba(0,0,0,0.55)]"
        >
          {loading ? (
            <li className="flex items-center gap-2 px-3 py-2.5 text-sm text-[#a1a1aa]">
              <Spinner size={16} />
              {loadingText}
            </li>
          ) : listItems.length === 0 ? (
            <li className="px-3 py-2.5 text-sm text-[#71717a]">
              {noOptionsText}
            </li>
          ) : (
            listItems.map((item, index) => {
              if (item.kind === "create") {
                return (
                  <li
                    key={`create-${item.name}`}
                    role="option"
                    aria-selected={false}
                    onMouseDown={(event) => {
                      event.preventDefault();
                      commitItem(item);
                    }}
                    onMouseEnter={() => setActiveIndex(index)}
                    className={cn(
                      "flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-[#f59e0b] transition",
                      index === activeIndex
                        ? "bg-[#d97706]/15"
                        : "hover:bg-[#d97706]/10"
                    )}
                  >
                    <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>เพิ่ม &quot;{item.name}&quot;</span>
                  </li>
                );
              }

              const selected = isSelected(item.option);
              return (
                <li
                  key={item.option.id}
                  role="option"
                  aria-selected={selected}
                  onMouseDown={(event) => {
                    event.preventDefault();
                    commitItem(item);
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
                  <span className="truncate">{item.option.name}</span>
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
    </div>
  );
}

export default function MangaForm({ manga, mode }: MangaFormProps) {
  const router = useRouter();
  const returnTo = useDashboardReturn(
    mode === "admin" ? "/dashboard/admin/manga" : "/dashboard/submissions"
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const submissionRequest = useRef<string | null>(null);
  const completed = useRef(false);
  const [sent, setSent] = useState(false);
  const newSubmission = mode === "submission" && !manga;
  const [remaining, setRemaining] = useState<number | null>(null);
  useEffect(() => {
    if (!newSubmission) return;
    const controller = new AbortController();
    void fetch("/api/submissions", {cache:"no-store", signal:controller.signal})
      .then(async res => { if (res.ok) {
        const data = await res.json();
        if (!controller.signal.aborted) setRemaining(data.remaining);
      }})
      .catch(() => { /* Retry before uploading. */ });
    return () => controller.abort();
  }, [newSubmission]);
  const cachePendingRef = useRef(false);
  const [cacheRefreshPending, setCacheRefreshPending] = useState(false);
  const retryingFiles = useRef(new Set<string>());
  const [retryCount, setRetryCount] = useState(0);
  const uploaderRef = useRef<DraftFileUploader | null>(null);
  const requestController = useRef<AbortController | null>(null);
  const uploader = () => {
    if (!requestController.current || requestController.current.signal.aborted)
      throw new Error("ยกเลิกการอัปโหลดแล้ว");
    return (uploaderRef.current ??= new DraftFileUploader());
  };
  const formFetch = (url: string, options?: RequestInit) =>
    authFetch(url, {
      ...options,
      signal: AbortSignal.any([
        requestController.current!.signal,
        AbortSignal.timeout(120_000),
      ]),
    });
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const formRef = useRef<HTMLFormElement>(null);
  const pagesInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);
  const scheduleInputRef = useRef<HTMLInputElement>(null);
  const pendingInvalidField = useRef<string | null>(null);
  const [scheduleDialogOpen, setScheduleDialogOpen] = useState(false);
  const [publishNowConfirmOpen, setPublishNowConfirmOpen] = useState(false);
  const [storedIsHidden, setStoredIsHidden] = useState(manga?.isHidden ?? false);
  const [storedScheduledAt, setStoredScheduledAt] = useState<string | null>(
    manga?.scheduledPublishAt ?? null
  );

  const focusInvalidField = (field: string) => {
    if (field === "scheduledPublishAt") {
      scheduleInputRef.current?.focus();
      return;
    }
    if (scheduleDialogOpen) {
      pendingInvalidField.current = field;
      setScheduleDialogOpen(false);
      return;
    }
    const selectors: Record<string, string> = {
      title: '[name="title"]',
      slug: '[name="slug"]',
      description: '[name="description"]',
      authorName: '[name="authorName"]',
      authorId: "#author-autocomplete",
      categoryId: "#category-autocomplete",
      tagIds: "#tags-autocomplete",
      coverImage: "#manga-cover-field",
      pages: "#manga-pages-field",
      scheduledPublishAt: "#scheduled-publish-at",
    };
    const selector = selectors[field];
    if (!selector) return;
    const element = formRef.current?.querySelector<HTMLElement>(selector);
    element?.focus();
    element?.scrollIntoView({ block: "center", behavior: "smooth" });
  };

  const [uploadFiles, setUploadFiles] = useState<UploadFileStatus[]>([]);
  const [uploadedUrls, setUploadedUrls] = useState<Record<string, string>>({});

  // Modal State
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [notificationType, setNotificationType] = useState<"success" | "error">(
    "success"
  );
  const [notificationTitle, setNotificationTitle] = useState("");
  const [notificationMessage, setNotificationMessage] = useState("");
  const [previewPage, setPreviewPage] = useState<{
    src: string;
    title: string;
  } | null>(null);
  const [previewZoom, setPreviewZoom] = useState(1);

  const unsaved = useUnsavedWork();

  // Form State
  const [title, setTitle] = useState(manga?.title || "");
  const [slug, setSlug] = useState(manga?.slug || "");
  const [scheduledLocalTime, setScheduledLocalTime] = useState("");
  const [adminTimeZone, setAdminTimeZone] = useState("");
  const [serverTime, setServerTime] = useState("");
  const [clockError, setClockError] = useState(false);
  const [clockRefresh, setClockRefresh] = useState(0);
  const serverClock = useRef<{
    milliseconds: number;
    receivedAt: number;
  } | null>(null);

  const prevMangaPubRef = useRef({
    id: manga?.id,
    isHidden: manga?.isHidden,
    scheduledPublishAt: manga?.scheduledPublishAt,
  });

  useEffect(() => {
    const prev = prevMangaPubRef.current;
    if (
      prev.id !== manga?.id ||
      prev.isHidden !== manga?.isHidden ||
      prev.scheduledPublishAt !== manga?.scheduledPublishAt
    ) {
      prevMangaPubRef.current = {
        id: manga?.id,
        isHidden: manga?.isHidden,
        scheduledPublishAt: manga?.scheduledPublishAt,
      };
      setStoredIsHidden(manga?.isHidden ?? false);
      setStoredScheduledAt(manga?.scheduledPublishAt ?? null);
    }
  }, [manga?.id, manga?.isHidden, manga?.scheduledPublishAt]);

  useEffect(() => {
    if (mode !== "admin") return;
    setAdminTimeZone(Intl.DateTimeFormat().resolvedOptions().timeZone);
    if (storedIsHidden && storedScheduledAt)
      setScheduledLocalTime(toLocalPublicationInput(storedScheduledAt));
  }, [mode, storedIsHidden, storedScheduledAt]);

  useEffect(() => {
    if (mode !== "admin" || !scheduleDialogOpen) return;
    const controller = new AbortController();
    setClockError(false);
    fetch("/api/admin/time", {
      cache: "no-store",
      signal: AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(10_000),
      ]),
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("Server time unavailable");
        const data: unknown = await response.json();
        if (
          !data ||
          typeof data !== "object" ||
          !("now" in data) ||
          typeof data.now !== "string" ||
          !Number.isFinite(Date.parse(data.now))
        )
          throw new Error("Invalid server time");
        if (controller.signal.aborted) return;
        serverClock.current = {
          milliseconds: Date.parse(data.now),
          receivedAt: performance.now(),
        };
        setServerTime(data.now);
      })
      .catch(() => {
        if (!controller.signal.aborted) setClockError(true);
      });
    return () => controller.abort();
  }, [mode, clockRefresh, scheduleDialogOpen]);

  const [description, setDescription] = useState(manga?.description || "");
  const [authorName, setAuthorName] = useState(
    manga?.authorName || ""
  );
  const [categoryId, setCategoryId] = useState(manga?.categoryId || "");
  const [selectedTags, setSelectedTags] = useState<Tag[]>(manga?.tags || []);
  const [selectedAuthor, setSelectedAuthor] = useState<Author | null>(
    manga?.author || null
  );
  const [pendingAuthorName, setPendingAuthorName] = useState(manga?.authorProposal?.name ?? "");

  const categoryOptions = useCatalogOptions<Category>("categories", [
    categoryId,
  ]);
  const tagOptions = useCatalogOptions<Tag>(
    "tags",
    selectedTags.map((tag) => tag.id)
  );
  const authorOptions = useCatalogOptions<Author>(
    "authors",
    selectedAuthor ? [selectedAuthor.id] : []
  );
  const availableCategories = categoryOptions.items;
  const setAvailableCategories = categoryOptions.setItems;
  const availableTags = tagOptions.items;
  const setAvailableTags = tagOptions.setItems;
  const availableAuthors = authorOptions.items;
  const setAvailableAuthors = authorOptions.setItems;
  const optionsLoading =
    categoryOptions.loading || tagOptions.loading || authorOptions.loading;
  const optionsErrors = [
    categoryOptions.error ? "หมวดหมู่" : "",
    tagOptions.error ? "แท็ก" : "",
    authorOptions.error ? "ผู้แต่ง" : "",
  ].filter(Boolean);
  const loadOptions = () => {
    categoryOptions.refresh();
    tagOptions.refresh();
    authorOptions.refresh();
  };

  // Unified Page State
  const [pageItems, setPageItems] = useState<PageItem[]>(() => {
    const initialPages = normalizeMangaPages(manga?.pages);
    return initialPages.map((page, index) => ({
      id: `existing-${index}-${Date.now()}`,
      type: "url",
      content: page.url,
      preview: page.url,
    }));
  });

  // Cover State
  const [coverItem, setCoverItem] = useState<PageItem | null>(() => {
    if (manga?.coverImage) {
      return {
        id: "cover-existing",
        type: "url",
        content: manga.coverImage,
        preview: manga.coverImage,
      };
    }
    return null;
  });
  const pageItemsRef = useRef(pageItems);
  const coverItemRef = useRef(coverItem);

  // Author Credits State
  type AuthorCredit = { url: string; label: string; icon: string };
  const [credits, setCredits] = useState<AuthorCredit[]>(() => {
    return manga?.authorProposal?.credits ?? [];
  });

  // DnD Sensors
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  useEffect(() => {
    pageItemsRef.current = pageItems;
  }, [pageItems]);

  useEffect(() => {
    coverItemRef.current = coverItem;
  }, [coverItem]);

  const handleDragEnd = (event: DragEndEvent) => {
    unsaved.markDirty();
    if (
      submittingRef.current ||
      cachePendingRef.current ||
      retryingFiles.current.size
    )
      return;
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setPageItems((items) => {
        const oldIndex = items.findIndex((item) => item.id === active.id);
        const newIndex = items.findIndex((item) => item.id === over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }
  };

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (
      submittingRef.current ||
      cachePendingRef.current ||
      retryingFiles.current.size
    )
      return;
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    const selectionError = mangaImageSelectionError(file);
    if (selectionError) {
      setFieldErrors((previous) => ({
        ...previous,
        coverImage: selectionError,
      }));
      return;
    }
    setFieldErrors((previous) => ({ ...previous, coverImage: "" }));

    if (coverItem?.type === "file") {
      URL.revokeObjectURL(coverItem.preview);
    }
    if (coverItem) {
      setUploadFiles((files) => files.filter((f) => f.id !== coverItem.id));
    }

    setCoverItem(createFileItem(file));
    e.target.value = "";
  };

  const handlePagesUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (
      submittingRef.current ||
      cachePendingRef.current ||
      retryingFiles.current.size
    )
      return;
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const selectedFiles = Array.from(files);
    e.target.value = "";
    if (mode === "submission" && pageItems.length + selectedFiles.length > submissionPageLimit) {
      setFieldErrors(previous => ({...previous, pages: "ฝากลงได้สูงสุด " + submissionPageLimit + " หน้า ไม่รวมปก"}));
      return;
    }
    const invalid = selectedFiles
      .map(mangaImageSelectionError)
      .filter(Boolean);
    if (invalid.length) {
      setFieldErrors((previous) => ({
        ...previous,
        pages: invalid.join(" · "),
      }));
      return;
    }
    setFieldErrors((previous) => ({ ...previous, pages: "" }));
    const newItems = selectedFiles.map(createFileItem);
    setPageItems((prev) => [...prev, ...newItems]);
  };

  const handleRemovePage = (id: string) => {
    if (
      submittingRef.current ||
      cachePendingRef.current ||
      retryingFiles.current.size
    )
      return;
    setPageItems((prev) => {
      const item = prev.find((p) => p.id === id);
      if (item?.type === "file") {
        URL.revokeObjectURL(item.preview);
      }
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleRemoveCover = () => {
    if (
      submittingRef.current ||
      cachePendingRef.current ||
      retryingFiles.current.size
    )
      return;
    if (coverItem?.type === "file") {
      URL.revokeObjectURL(coverItem.preview);
    }
    if (coverItem) {
      setUploadFiles((files) => files.filter((f) => f.id !== coverItem.id));
    }
    setCoverItem(null);
  };

  // Cleanup object URLs on unmount
  useEffect(() => {
    requestController.current = new AbortController();
    return () => {
      requestController.current?.abort();
      uploaderRef.current?.abortAll();
      uploaderRef.current = null;
      pageItemsRef.current.forEach((item) => {
        if (item.type === "file") URL.revokeObjectURL(item.preview);
      });
      if (coverItemRef.current?.type === "file") {
        URL.revokeObjectURL(coverItemRef.current.preview);
      }
    };
  }, []);

  const headerGhostBtnClass = cn(
    dashboardGhostButtonClass,
    "border border-white/10 bg-white/[0.03] px-3.5 text-[#f4f4f5] hover:border-white/[0.16] hover:bg-white/[0.08] hover:text-[#f4f4f5]"
  );
  const headerSecondaryBtnClass = cn(
    dashboardSecondaryButtonClass,
    "border-[#f59e0b]/25 bg-[#f59e0b]/[0.07] text-[#f4f4f5] shadow-[0_10px_22px_rgba(0,0,0,0.14)]"
  );
  const mediaActionBtnClass =
    "inline-flex min-h-[38px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[#f59e0b]/25 bg-[#f59e0b]/[0.08] px-3.5 py-1.5 text-sm font-bold text-[#f4f4f5] transition hover:border-[#f59e0b]/45 hover:bg-[#f59e0b]/15 disabled:cursor-not-allowed disabled:opacity-45";

  const pageTitle = manga
    ? mode === "admin"
      ? "แก้ไขมังงะ"
      : "แก้ไขรายการฝากลง"
    : mode === "admin"
      ? "สร้างมังงะใหม่"
      : "ฝากลงมังงะ";

  const pageDescription =
    mode === "admin"
      ? "จัดการข้อมูลหลัก ปก เนื้อหา เมทาดาทา และลำดับหน้าของเรื่องให้พร้อมเผยแพร่"
      : "กรอกข้อมูลเรื่อง ปก หน้าอ่าน และรายละเอียดที่จำเป็นเพื่อส่งให้ทีมตรวจสอบ";

  const isScheduledManga = Boolean(manga && storedIsHidden && storedScheduledAt);

  const primaryActionLabel = manga
    ? mode === "admin"
      ? isScheduledManga
        ? "บันทึกโดยคงเวลาเดิม"
        : storedIsHidden
          ? "บันทึกฉบับร่าง"
          : "อัปเดตมังงะ"
      : "อัปเดตรายการฝากลง"
    : mode === "admin"
      ? "สร้างมังงะ"
      : "ส่งรายการฝากลง";

  // Credit Handlers
  const handleAddCredit = () =>
    setCredits([...credits, { url: "", label: "", icon: "" }]);
  const handleRemoveCredit = (index: number) => {
    const newCredits = [...credits];
    newCredits.splice(index, 1);
    setCredits(newCredits);
  };
  const handleCreditChange = (
    index: number,
    field: keyof AuthorCredit,
    value: string
  ) => {
    const newCredits = [...credits];
    newCredits[index] = { ...newCredits[index], [field]: value };
    setCredits(newCredits);
  };
  const handleFetchCreditInfo = async (index: number) => {
    const original = credits[index];
    const url = original.url;
    if (!url) return;
    try {
      const res = await authFetch(
        `/api/metadata?url=${encodeURIComponent(url)}`
      );
      if (!res.ok) throw new Error("ไม่สามารถดึงข้อมูลลิงก์ได้");
      const data = await res.json();
      if (!submittingRef.current)
        setCredits((current) => enrichUnchangedItem(current, original, data));
    } catch {
      // Ignore metadata preview failures
    }
  };

  const handleCreateTag = async (inputValue: string) => {
    try {
      const res = await authFetch("/api/tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: inputValue }),
      });
      if (!res.ok) throw new Error("ไม่สามารถสร้างแท็กได้");
      const newTag = await res.json();
      setAvailableTags((prev) => [...prev, newTag]);
      setSelectedTags((prev) => [...prev, newTag]);
    } catch (err) {
      console.error("Error creating tag:", err);
      setError("ไม่สามารถสร้างแท็กได้");
    }
  };

  const handleCreateCategory = async (inputValue: string) => {
    try {
      const res = await authFetch("/api/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: inputValue }),
      });
      if (!res.ok) throw new Error("ไม่สามารถสร้างหมวดหมู่ได้");
      const newCategory = await res.json();
      setAvailableCategories((prev) => [...prev, newCategory]);
      setCategoryId(newCategory.id);
    } catch (err) {
      console.error("Error creating category:", err);
      setError("ไม่สามารถสร้างหมวดหมู่ได้");
    }
  };

  const handleCreateAuthor = (inputValue: string) => {
    setPendingAuthorName(inputValue);
    setCredits([]);
    setSelectedAuthor(null);
    setAuthorName(inputValue);
  };

  const executeSubmit = async (
    publicationAction?: "draft" | "publish" | "schedule"
  ): Promise<boolean> => {
    if (
      submittingRef.current ||
      cachePendingRef.current ||
      retryingFiles.current.size
    ) {
      return false;
    }
    if (completed.current) return false;
    const nextErrors: Record<string, string> = {};
    const scheduledPublishAt =
      publicationAction === "schedule"
        ? fromLocalPublicationInput(scheduledLocalTime)
        : null;
    if (publicationAction === "schedule") {
      const clock = serverClock.current;
      if (!scheduledPublishAt)
        nextErrors.scheduledPublishAt = "กรุณาเลือกวันและเวลาที่ถูกต้อง";
      else if (!clock)
        nextErrors.scheduledPublishAt = "กรุณาอัปเดตเวลาระบบก่อนตั้งเวลา";
      else if (
        Date.parse(scheduledPublishAt) <=
        clock.milliseconds + performance.now() - clock.receivedAt
      )
        nextErrors.scheduledPublishAt = "กรุณาเลือกเวลาหลังเวลาปัจจุบันของระบบ";
    }
    if (!title.trim()) nextErrors.title = "กรุณากรอกชื่อเรื่อง";
    const checkedSlug = mangaSlug.safeParse(slug);
    if (!checkedSlug.success) nextErrors.slug = !slug.trim() ? "กรุณาระบุ slug ของเรื่อง" : checkedSlug.error.issues[0].message;
    const authorProposal = mode === "submission" && pendingAuthorName
      ? {name: pendingAuthorName, credits: credits.filter(c => c.url || c.label || c.icon)}
      : null;
    if (authorProposal && !authorProposalSchema.safeParse(authorProposal).success)
      nextErrors.authorId = "ตรวจสอบชื่อผู้แต่งและเครดิต กรุณาใช้ลิงก์ http หรือ https";
    if (!coverItem) nextErrors.coverImage = "กรุณาเลือกรูปปก";
    if (mode === "submission" && pageItems.length === 0)
      nextErrors.pages = "กรุณาเพิ่มหน้าภาพอย่างน้อย 1 หน้า";
    if (mode === "submission" && pageItems.length > submissionPageLimit)
      nextErrors.pages = "ฝากลงได้สูงสุด " + submissionPageLimit + " หน้า ไม่รวมปก";
    if (mode === "submission" && title.trim().length > 200) nextErrors.title = "ชื่อเรื่องยาวเกิน 200 ตัวอักษร";
    if (mode === "submission" && description.length > 5000) nextErrors.description = "คำอธิบายยาวเกิน 5,000 ตัวอักษร";
    if (mode === "submission" && selectedTags.length > 100) nextErrors.tagIds = "เลือกได้สูงสุด 100 แท็ก";
    setFieldErrors(nextErrors);
    setError("");
    const firstInvalid = Object.keys(nextErrors)[0];
    if (firstInvalid || !coverItem) {
      focusInvalidField(firstInvalid || "coverImage");
      return false;
    }
    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      if (newSubmission) {
        submissionRequest.current ??= crypto.randomUUID();
        const check = await formFetch("/api/submissions?requestId=" + submissionRequest.current, {cache:"no-store"});
        if (!check.ok) throw new Error("ตรวจสอบโควตาไม่ได้ กรุณาตรวจสอบการเข้าสู่ระบบแล้วลองใหม่");
        const quota = await check.json();
        setRemaining(quota.remaining);
        if (quota.submissionId) {
          completed.current = true;
          setSent(true);
          unsaved.markSaved();
          setNotificationType("success");
          setNotificationTitle("ส่งรายการนี้แล้ว");
          setNotificationMessage("พบรายการที่ส่งไว้ก่อนหน้านี้ กรุณาตรวจสอบและแก้ไขจากรายการของฉัน");
          setNotificationOpen(true);
          return true;
        }
        if (quota.remaining <= 0) throw new Error("ใช้โควตาฝากลงวันนี้ครบแล้ว กรุณาลองใหม่หลังเที่ยงคืนตามเวลาไทย");
      }
      const uploadedUrlMap: Record<string, string> = { ...uploadedUrls };

      // 0. Create pending author if exists (with credits)
      let finalAuthorId = selectedAuthor?.id || null;

      if (mode === "admin" && pendingAuthorName) {
        try {
          const authorBody: { name: string; socialLinks?: string } = {
            name: pendingAuthorName,
          };

          if (credits.length > 0) {
            authorBody.socialLinks = JSON.stringify(credits);
          }

          const authorRes = await formFetch("/api/authors", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(authorBody),
          });

          if (!authorRes.ok) throw new Error("ไม่สามารถสร้างข้อมูลผู้แต่งได้");

          const newAuthor = await authorRes.json();
          finalAuthorId = newAuthor.id;

          setAvailableAuthors((prev) =>
            prev.some((author) => author.id === newAuthor.id)
              ? prev
              : [...prev, newAuthor]
          );
          setSelectedAuthor(newAuthor);
          setPendingAuthorName("");
        } catch (err) {
          throw new Error(
            `ไม่สามารถสร้างข้อมูลผู้แต่งได้: ${
              err instanceof Error
                ? err.message
                : "เกิดข้อผิดพลาดที่ไม่ทราบสาเหตุ"
            }`
          );
        }
      }

      // Cover and pages share progress, retry checkpoints, and the upload queue.
      const fileItems = [coverItem, ...pageItems].filter(
        (p) => p.type === "file"
      );
      const filesToUpload = fileItems.filter((item) => !uploadedUrls[item.id]);

      if (filesToUpload.length > 0) {
        setUploadFiles((prev) => {
          const existing = new Map(prev.map((f) => [f.id, f]));
          const newFiles = filesToUpload.map((item) => ({
            id: item.id,
            name: item.content.name,
            size: item.content.size,
            progress: 0,
            status: "pending" as const,
          }));

          const merged = [...prev];
          newFiles.forEach((f) => {
            if (!existing.has(f.id)) {
              merged.push(f);
            } else {
              const idx = merged.findIndex((x) => x.id === f.id);
              if (idx !== -1) merged[idx] = f;
            }
          });
          return merged;
        });

        const queue = [...filesToUpload];
        const activeUploads = new Set<Promise<void>>();
        const CONCURRENCY = 6;
        let hasUploadErrors = false;

        const uploadFile = async (
          item: Extract<PageItem, { type: "file" }>
        ) => {
          try {
            const url = await uploader().upload(
              item.id,
              item.content,
              (progress) => {
                setUploadFiles((previous) =>
                  previous.map((file) =>
                    file.id === item.id
                      ? { ...file, progress, status: "uploading" }
                      : file
                  )
                );
              }
            );
            uploadedUrlMap[item.id] = url;
            setUploadedUrls((previous) => ({ ...previous, [item.id]: url }));
            setUploadFiles((previous) =>
              previous.map((file) =>
                file.id === item.id
                  ? {
                      ...file,
                      progress: 100,
                      status: "completed",
                      error: undefined,
                    }
                  : file
              )
            );
          } catch (err) {
            const message =
              err instanceof Error ? err.message : "อัปโหลดไฟล์ไม่สำเร็จ";
            setUploadFiles((previous) =>
              previous.map((file) =>
                file.id === item.id
                  ? { ...file, status: "error", error: message }
                  : file
              )
            );
            throw err;
          }
        };

        while (queue.length > 0 || activeUploads.size > 0) {
          while (queue.length > 0 && activeUploads.size < CONCURRENCY) {
            const item = queue.shift()!;
            const promise = uploadFile(item)
              .then(() => {
                activeUploads.delete(promise);
              })
              .catch((err) => {
                activeUploads.delete(promise);
                hasUploadErrors = true;
                console.error(`Failed to upload ${item.id}:`, err);
              });
            activeUploads.add(promise);
          }

          if (activeUploads.size > 0) {
            await Promise.race(activeUploads);
          }
        }

        if (hasUploadErrors) {
          throw new Error("มีบางไฟล์อัปโหลดไม่สำเร็จ กรุณาลองใหม่อีกครั้ง");
        }
      }

      const finalCoverUrl =
        coverItem.type === "url"
          ? coverItem.content
          : uploadedUrlMap[coverItem.id];
      if (!finalCoverUrl)
        throw new Error("อัปโหลดรูปปกไม่สมบูรณ์ กรุณาเลือกไฟล์และลองใหม่อีกครั้ง");

      const finalPages = pageItems.map((item) => {
        if (item.type === "url") return item.content;
        return uploadedUrlMap[item.id] || uploadedUrls[item.id];
      });

      if (finalPages.some((p) => !p)) {
        throw new Error("อัปโหลดบางหน้าของเรื่องไม่สมบูรณ์ กรุณาลองอัปโหลดใหม่");
      }

      const selectedTagIds = selectedTags.map((t) => t.id);

      const body =
        mode === "admin"
          ? {
              title,
              slug,
              description,
              coverImage: finalCoverUrl,
              pages: finalPages,
              categoryId: categoryId || null,
              authorId: finalAuthorId,
              // Ordinary edits preserve the current database visibility.
              isHidden:
                publicationAction === "draft" ||
                publicationAction === "schedule"
                  ? true
                  : publicationAction === "publish"
                    ? false
                    : manga
                      ? undefined
                      : false,
              ...(publicationAction === "schedule"
                ? { scheduledPublishAt, publicationTimeZone: adminTimeZone }
                : {}),
              selectedTags: selectedTagIds,
              authorName: authorName || null,
            }
          : {
              title,
              slug,
              description,
              coverImage: finalCoverUrl,
              pages: finalPages,
              categoryId: categoryId || null,
              authorId: finalAuthorId,
              ...(newSubmission ? {requestId:submissionRequest.current} : {}),
              authorProposal,
              tagIds: selectedTagIds,
              status: "PENDING",
            };

      const endpoint =
        mode === "admin"
          ? manga
            ? `/api/manga/${manga.id}`
            : "/api/manga"
          : manga
            ? `/api/submissions/${manga.id}`
            : "/api/submissions";
      const method = manga ? "PUT" : "POST";

      const response = await formFetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        const res = await response.json();
        let errorMessage = res.error || "บันทึกรายการไม่สำเร็จ";

        if (typeof errorMessage === "object") {
          if (errorMessage.fieldErrors) {
            const nextFieldErrors: Record<string, string> = {};
            for (const [field, messages] of Object.entries(
              errorMessage.fieldErrors
            )) {
              if (Array.isArray(messages) && typeof messages[0] === "string")
                nextFieldErrors[field] = messages[0];
            }
            setFieldErrors(nextFieldErrors);
            const firstServerInvalid = Object.keys(nextFieldErrors)[0];
            if (firstServerInvalid) {
              setError("กรุณาตรวจสอบข้อมูลในช่องที่แจ้งข้อผิดพลาด");
              focusInvalidField(firstServerInvalid);
              return false;
            }
            errorMessage =
              errorMessage.formErrors?.[0] || "ข้อมูลไม่ผ่านการตรวจสอบ";
          } else {
            errorMessage = JSON.stringify(errorMessage);
          }
        }

        throw new Error(errorMessage);
      }

      const data = await response.json();
      setScheduleDialogOpen(false);
      setPublishNowConfirmOpen(false);
      if (mode === "admin") {
        if (typeof data.isHidden === "boolean") {
          setStoredIsHidden(data.isHidden);
        } else if (
          publicationAction === "draft" ||
          publicationAction === "schedule"
        ) {
          setStoredIsHidden(true);
        } else if (publicationAction === "publish") {
          setStoredIsHidden(false);
        }
        if ("scheduledPublishAt" in data) {
          setStoredScheduledAt(
            typeof data.scheduledPublishAt === "string"
              ? data.scheduledPublishAt
              : null
          );
        } else if (publicationAction === "schedule") {
          setStoredScheduledAt(scheduledPublishAt);
        } else if (
          publicationAction === "draft" ||
          publicationAction === "publish"
        ) {
          setStoredScheduledAt(null);
        }
        router.refresh();
      }
      if (newSubmission) {
        completed.current = true;
        setSent(true);
      }
      unsaved.markSaved();
      const cachePending =
        mode === "admin" &&
        (data.cache_refresh_pending === true ||
          response.headers?.get("X-Magga-Cache-Refresh") === "pending");
      cachePendingRef.current = cachePending;
      setCacheRefreshPending(cachePending);

      setNotificationType("success");
      setNotificationTitle(
        manga
          ? mode === "admin"
            ? "อัปเดตมังงะสำเร็จ"
            : "อัปเดตรายการฝากลงสำเร็จ"
          : mode === "admin"
            ? "สร้างมังงะสำเร็จ"
            : "ส่งรายการฝากลงสำเร็จ"
      );
      setNotificationMessage(
        publicationAction === "schedule"
          ? `ตั้งเวลาเผยแพร่ "${title}" วันที่ ${new Date(scheduledPublishAt!).toLocaleString("th-TH")} (${adminTimeZone}) แล้ว`
          : mode === "admin" &&
              (publicationAction === "draft" ||
                (publicationAction === undefined &&
                  storedIsHidden &&
                  !storedScheduledAt))
            ? `บันทึกฉบับร่าง "${title}" เรียบร้อยแล้ว`
            : manga
              ? `อัปเดตรายการ "${title}" เรียบร้อยแล้ว`
              : mode === "admin"
                ? `สร้างรายการ "${title}" เรียบร้อยแล้ว`
                : `ส่ง "${title}" เข้าตรวจเรียบร้อยแล้ว`
      );
      if (cachePending) {
        setNotificationTitle("บันทึกแล้ว แต่หน้าเว็บยังไม่อัปเดต");
        setNotificationMessage(
          "บันทึกข้อมูลเรียบร้อยแล้ว แต่หน้าเว็บอาจยังแสดงข้อมูลเดิม กดรีเฟรชแคชอีกครั้งโดยไม่ต้องบันทึกซ้ำ"
        );
      }
      setNotificationOpen(true);
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
      setNotificationType("error");
      setNotificationTitle("เกิดข้อผิดพลาด");
      setNotificationMessage(
        err instanceof Error ? err.message : "เกิดข้อผิดพลาดที่ไม่คาดคิด"
      );
      setNotificationOpen(true);
      return false;
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (
    e: FormEvent,
    publicationAction?: "draft" | "publish" | "schedule"
  ) => {
    e.preventDefault();
    await executeSubmit(publicationAction);
  };

  const handleRetryUpload = async (fileId: string) => {
    if (
      submittingRef.current ||
      cachePendingRef.current ||
      retryingFiles.current.has(fileId)
    )
      return;
    const item = [coverItem, ...pageItems].find((page) => page?.id === fileId);
    if (!item || item.type !== "file") return;
    retryingFiles.current.add(fileId);
    setRetryCount(retryingFiles.current.size);
    setUploadFiles((previous) =>
      previous.map((file) =>
        file.id === fileId
          ? { ...file, status: "uploading", progress: 0, error: undefined }
          : file
      )
    );
    try {
      const url = await uploader().upload(
        fileId,
        item.content,
        (progress) => {
          setUploadFiles((previous) =>
            previous.map((file) =>
              file.id === fileId ? { ...file, progress } : file
            )
          );
        }
      );
      setUploadedUrls((previous) => ({ ...previous, [fileId]: url }));
      setUploadFiles((previous) =>
        previous.map((file) =>
          file.id === fileId
            ? { ...file, status: "completed", progress: 100, error: undefined }
            : file
        )
      );
    } catch (err) {
      setUploadFiles((previous) =>
        previous.map((file) =>
          file.id === fileId
            ? {
                ...file,
                status: "error",
                error:
                  err instanceof Error ? err.message : "อัปโหลดไฟล์ไม่สำเร็จ",
              }
            : file
        )
      );
    } finally {
      retryingFiles.current.delete(fileId);
      setRetryCount(retryingFiles.current.size);
    }
  };

  const handleCloseNotification = () => {
    setNotificationOpen(false);
    if (completed.current) router.replace("/dashboard/submissions");
  };

  const handleClosePreview = () => {
    setPreviewPage(null);
    setPreviewZoom(1);
  };

  const handleZoomIn = () => {
    setPreviewZoom((prev) => Math.min(prev + 0.25, 3));
  };

  const handleZoomOut = () => {
    setPreviewZoom((prev) => Math.max(prev - 0.25, 0.75));
  };

  const handlePreviewWheel = (event: WheelEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (event.deltaY < 0) {
      setPreviewZoom((prev) => Math.min(prev + 0.12, 3));
      return;
    }
    setPreviewZoom((prev) => Math.max(prev - 0.12, 0.75));
  };

  const handleGoToList = () => {
    setNotificationOpen(false);
    if (completed.current) router.replace("/dashboard/submissions");
    else router.push(returnTo(), { scroll: false });
  };

  const currentAuthorValue: Author | null = pendingAuthorName
    ? ({ id: "pending", name: pendingAuthorName } as Author)
    : selectedAuthor;

  const currentCategoryValue: Category | null =
    availableCategories.find((c) => c.id === categoryId) || null;

  const noOptionsText = optionsErrors.length
    ? "โหลดตัวเลือกไม่ได้ กรุณากดลองใหม่ด้านบน"
    : "ไม่มีตัวเลือก";

  return (
    <>
      {cacheRefreshPending && (
        <CacheRefreshNotice
          onRefreshed={() => {
            cachePendingRef.current = false;
            setCacheRefreshPending(false);
            handleGoToList();
          }}
        />
      )}

      <FormRoot
        component="form"
        ref={formRef}
        onChangeCapture={unsaved.markDirty}
        onSubmit={(e) => handleSubmit(e)}
      >
        <fieldset
          disabled={sent || isSubmitting || cacheRefreshPending || retryCount > 0}
          onClickCapture={(event) => {
            if (
              submittingRef.current ||
              cachePendingRef.current ||
              retryingFiles.current.size
            )
              event.stopPropagation();
          }}
          className="m-0 min-w-0 border-0 p-0"
        >
          <p role="status" className="mb-2 text-sm text-[#a1a1aa]">
            {unsaved.dirty
              ? "มีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก"
              : "ข้อมูลพร้อมแก้ไข"}
          </p>

          <DashboardPageHeader
            eyebrow={mode === "admin" ? "CONTENT MANAGER" : "SUBMISSION"}
            title={pageTitle}
            description={pageDescription}
          >
            <button
              type="button"
              onClick={() => {
                if (unsaved.confirmLeave())
                  router.push(returnTo(), { scroll: false });
              }}
              disabled={isSubmitting}
              className={headerGhostBtnClass}
            >
              ย้อนกลับ
            </button>

            {mode === "admin" && !manga && (
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  void handleSubmit(e, "draft");
                }}
                disabled={isSubmitting}
                className={headerSecondaryBtnClass}
              >
                บันทึกเป็นฉบับร่าง
              </button>
            )}

            {manga && storedIsHidden && mode === "admin" && (
              <ActionButton
                type="button"
                startIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
                onClick={(e) => {
                  if (isScheduledManga) setPublishNowConfirmOpen(true);
                  else void handleSubmit(e, "publish");
                }}
                disabled={isSubmitting}
                className={headerSecondaryBtnClass}
              >
                เผยแพร่มังงะ
              </ActionButton>
            )}

            {mode === "admin" && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setScheduledLocalTime(
                    isScheduledManga && storedScheduledAt
                      ? toLocalPublicationInput(storedScheduledAt)
                      : ""
                  );
                  setScheduleDialogOpen(true);
                }}
                className={headerGhostBtnClass}
              >
                {isScheduledManga ? "จัดการเวลาเผยแพร่" : "ตั้งเวลาเผยแพร่"}
              </button>
            )}

            <MaggaGlassActionButton
              tone="gold"
              size="md"
              disabled={isSubmitting || cacheRefreshPending || retryCount > 0}
              pendingLabel="กำลังบันทึก..."
              successLabel={
                manga
                  ? "อัปเดตสำเร็จ"
                  : mode === "admin"
                    ? "สร้างมังงะแล้ว"
                    : "ส่งรายการแล้ว"
              }
              errorLabel="ลองบันทึกอีกครั้ง"
              resetAfter={2400}
              onAction={async () => {
                const ok = await executeSubmit();
                if (!ok) throw new Error("submit-failed");
              }}
            >
              {primaryActionLabel}
            </MaggaGlassActionButton>
          </DashboardPageHeader>

          {mode === "submission" && (
            <p className="mb-2 min-h-6 text-sm text-magga-text-secondary" role="status">
              สูงสุด {submissionPageLimit} หน้า ไม่รวมปก
              {newSubmission && (" · วันนี้เหลือ " + (remaining ?? "…") + "/" + submissionDailyLimit + " เรื่อง · เริ่มนับใหม่เที่ยงคืนตามเวลาไทย")}
            </p>
          )}
          <div className="mb-6 min-h-[28px]" aria-live="polite">
            {optionsLoading && (
              <div
                role="status"
                className="flex items-center gap-2 text-sm text-[#a1a1aa]"
              >
                <Spinner size={18} label="กำลังโหลดตัวเลือก" />
                <span>กำลังโหลดหมวดหมู่ แท็ก และผู้แต่ง...</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {optionsErrors.length > 0 && (
              <div className="lg:col-span-12">
                <Alert
                  severity="error"
                  action={
                    <button
                      type="button"
                      disabled={optionsLoading}
                      onClick={() => void loadOptions()}
                      className="cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold text-red-200 transition hover:bg-red-500/20 disabled:opacity-50"
                    >
                      ลองใหม่
                    </button>
                  }
                >
                  โหลดข้อมูล{optionsErrors.join(" / ")}ไม่ได้ กรุณาลองใหม่
                  โดยข้อมูลที่กรอกไว้ยังอยู่
                </Alert>
              </div>
            )}

            {error && (
              <div className="lg:col-span-12">
                <Alert severity="error">{error}</Alert>
              </div>
            )}

            {/* Supporting Column: Story Details */}
            <div className="order-1 lg:order-2 lg:col-span-4">
              <DashboardSurface className="min-h-[600px]">
                <DashboardSectionTitle
                  title="ข้อมูลเรื่อง"
                  description="กรอกชื่อเรื่องและรายละเอียดประกอบภาพก่อนบันทึก"
                />

                <div className="flex flex-col gap-5">
                  {/* Title */}
                  <div>
                    <label
                      htmlFor="manga-title-input"
                      className="mb-1.5 block text-xs font-semibold text-[#a1a1aa]"
                    >
                      ชื่อเรื่อง <span className="text-[#ef4444]">*</span>
                    </label>
                    <input
                      id="manga-title-input"
                      name="title"
                      type="text"
                      required
                      value={title}
                      onChange={(e) => {
                        setTitle(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, title: "" }));
                      }}
                      className={cn(
                        dashboardTextFieldClass,
                        fieldErrors.title && "border-[#ef4444]"
                      )}
                    />
                    {fieldErrors.title && (
                      <p role="alert" className="mt-1 text-xs text-[#f87171]">
                        {fieldErrors.title}
                      </p>
                    )}
                  </div>

                  {/* Slug */}
                  <div>
                    <label
                      htmlFor="manga-slug-input"
                      className="mb-1.5 block text-xs font-semibold text-[#a1a1aa]"
                    >
                      Slug <span className="text-[#ef4444]">*</span>
                    </label>
                    <div className="relative flex items-center">
                      <input
                        id="manga-slug-input"
                        name="slug"
                        type="text"
                        required
                        value={slug}
                        onChange={(e) => {
                          setSlug(e.target.value);
                          setFieldErrors((prev) => ({ ...prev, slug: "" }));
                        }}
                        className={cn(
                          dashboardTextFieldClass,
                          "pr-11",
                          fieldErrors.slug && "border-[#ef4444]"
                        )}
                      />
                      <Tooltip
                        title="สร้างจากชื่อเรื่อง"
                        className="absolute right-1.5"
                      >
                        <button
                          type="button"
                          aria-label="Generate slug"
                          onClick={() => {
                            setSlug(generateMangaSlug(title));
                          }}
                          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-white/80 transition hover:bg-white/[0.08] hover:text-white"
                        >
                          <Wand2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </Tooltip>
                    </div>
                    <p
                      className={cn(
                        "mt-1 text-xs",
                        fieldErrors.slug ? "text-[#f87171]" : "text-[#71717a]"
                      )}
                    >
                      {fieldErrors.slug ||
                        `ตัวอย่างลิงก์: /${slug || "your-slug"}`}
                    </p>
                  </div>

                  {/* Description */}
                  <div>
                    <label
                      htmlFor="manga-description-input"
                      className="mb-1.5 block text-xs font-semibold text-[#a1a1aa]"
                    >
                      คำอธิบาย
                    </label>
                    <textarea
                      id="manga-description-input"
                      name="description"
                      rows={4}
                      value={description ?? ""}
                      onChange={(e) => {
                        setDescription(e.target.value);
                        setFieldErrors((prev) => ({
                          ...prev,
                          description: "",
                        }));
                      }}
                      className={cn(
                        dashboardTextFieldClass,
                        "resize-y",
                        fieldErrors.description && "border-[#ef4444]"
                      )}
                    />
                    {fieldErrors.description && (
                      <p role="alert" className="mt-1 text-xs text-[#f87171]">
                        {fieldErrors.description}
                      </p>
                    )}
                  </div>

                  {/* Author Autocomplete */}
                  <MetadataCombobox
                    id="author-autocomplete"
                    label="ผู้แต่ง"
                    placeholder={mode === "admin" ? "เลือกหรือสร้างผู้แต่ง" : "เลือกหรือเสนอผู้แต่งใหม่"}
                    options={availableAuthors}
                    value={currentAuthorValue}
                    loading={optionsLoading}
                    noOptionsText={noOptionsText}
                    errorText={fieldErrors.authorId}
                    onInputChange={(_, value, reason) => {
                      if (
                        reason === "input" ||
                        reason === "clear" ||
                        value === ""
                      )
                        authorOptions.setSearch(value);
                    }}
                    onCreate={(inputValue) => {
                      unsaved.markDirty();
                      handleCreateAuthor(inputValue);
                    }}
                    onSelectSingle={(newValue) => {
                      unsaved.markDirty();
                      setSelectedAuthor(newValue);
                      setPendingAuthorName("");
                      setAuthorName(newValue ? newValue.name : "");
                    }}
                  />

                  {/* Author Name for OG */}
                  {mode === "admin" && <div>
                    <label
                      htmlFor="manga-author-name-input"
                      className="mb-1.5 block text-xs font-semibold text-[#a1a1aa]"
                    >
                      ชื่อผู้แต่ง (Author Name for OG)
                    </label>
                    <input
                      id="manga-author-name-input"
                      name="authorName"
                      type="text"
                      placeholder="เช่น Aokana, Doujin Circle"
                      value={authorName}
                      onChange={(e) => {
                        setAuthorName(e.target.value);
                        setFieldErrors((prev) => ({
                          ...prev,
                          authorName: "",
                        }));
                      }}
                      className={cn(
                        dashboardTextFieldClass,
                        fieldErrors.authorName && "border-[#ef4444]"
                      )}
                    />
                    <p
                      className={cn(
                        "mt-1 text-xs",
                        fieldErrors.authorName
                          ? "text-[#f87171]"
                          : "text-[#71717a]"
                      )}
                    >
                      {fieldErrors.authorName ||
                        "สำหรับแสดงใน og:title เมื่อแชร์ลิงก์ (auto-filled from author)"}
                    </p>
                  </div>}

                  {/* Author Credits - Show only when adding new author */}
                  {pendingAuthorName && (
                    <div className={cn(dashboardInsetSurfaceClass, "p-4")}>
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <h3 className="text-sm font-bold text-[#a1a1aa]">
                          เครดิตผู้แต่งและโซเชียลลิงก์
                        </h3>
                        <button
                          type="button"
                          onClick={handleAddCredit}
                          className={cn(
                            dashboardGhostButtonClass,
                            "min-h-[36px] px-2.5 text-xs"
                          )}
                        >
                          เพิ่มเครดิต
                        </button>
                      </div>
                      {credits.length === 0 ? (
                        <p className="py-4 text-center text-sm text-[#9ca3af]">
                          ยังไม่มีเครดิตเพิ่มเติม
                        </p>
                      ) : (
                        <div className="flex flex-col gap-3">
                          {credits.map((credit, index) => (
                            <div
                              key={index}
                              className={cn(
                                dashboardInsetSurfaceClass,
                                "bg-black/20 p-3.5"
                              )}
                            >
                              <div className="flex flex-col gap-3">
                                <div className="flex items-end gap-1.5">
                                  <div className="min-w-0 flex-1">
                                    <label className="mb-1 block text-xs font-medium text-[#a1a1aa]">
                                      URL
                                    </label>
                                    <input
                                      type="text"
                                      value={credit.url}
                                      placeholder="https://example.com"
                                      onChange={(e) =>
                                        handleCreditChange(
                                          index,
                                          "url",
                                          e.target.value
                                        )
                                      }
                                      className={cn(
                                        dashboardTextFieldClass,
                                        "py-2"
                                      )}
                                    />
                                  </div>
                                  <Tooltip title="ดึงชื่อและไอคอนอัตโนมัติ">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleFetchCreditInfo(index)
                                      }
                                      disabled={!credit.url}
                                      aria-label="ดึงชื่อและไอคอนอัตโนมัติ"
                                      className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg text-white/80 transition hover:bg-white/[0.08] hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                      <Wand2
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </Tooltip>
                                  <Tooltip title="ลบเครดิต">
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveCredit(index)}
                                      aria-label="ลบเครดิต"
                                      className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-red-500/10 text-[#f87171] transition hover:bg-red-500/20"
                                    >
                                      <Trash2
                                        className="h-4 w-4"
                                        aria-hidden="true"
                                      />
                                    </button>
                                  </Tooltip>
                                </div>

                                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-[#a1a1aa]">
                                      ชื่อที่จะแสดง
                                    </label>
                                    <input
                                      type="text"
                                      value={credit.label}
                                      placeholder="เช่น Website, Twitter"
                                      onChange={(e) =>
                                        handleCreditChange(
                                          index,
                                          "label",
                                          e.target.value
                                        )
                                      }
                                      className={cn(
                                        dashboardTextFieldClass,
                                        "py-2"
                                      )}
                                    />
                                  </div>
                                  <div>
                                    <label className="mb-1 block text-xs font-medium text-[#a1a1aa]">
                                      ลิงก์ไอคอน
                                    </label>
                                    <input
                                      type="text"
                                      value={credit.icon}
                                      placeholder="https://example.com/icon.png"
                                      onChange={(e) =>
                                        handleCreditChange(
                                          index,
                                          "icon",
                                          e.target.value
                                        )
                                      }
                                      className={cn(
                                        dashboardTextFieldClass,
                                        "py-2"
                                      )}
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Category Autocomplete */}
                  <MetadataCombobox
                    id="category-autocomplete"
                    label="หมวดหมู่"
                    placeholder={mode === "admin" ? "เลือกหรือสร้างหมวดหมู่" : "เลือกหมวดหมู่"}
                    options={availableCategories}
                    value={currentCategoryValue}
                    loading={optionsLoading}
                    noOptionsText={noOptionsText}
                    errorText={fieldErrors.categoryId}
                    onInputChange={(_, value, reason) => {
                      if (
                        reason === "input" ||
                        reason === "clear" ||
                        value === ""
                      )
                        categoryOptions.setSearch(value);
                    }}
                    onCreate={mode === "admin" ? (inputValue) => {
                      unsaved.markDirty();
                      void handleCreateCategory(inputValue);
                    } : undefined}
                    onSelectSingle={(newValue) => {
                      unsaved.markDirty();
                      setCategoryId(newValue?.id || "");
                    }}
                  />

                  {/* Tags Autocomplete */}
                  <MetadataCombobox
                    id="tags-autocomplete"
                    label="แท็ก"
                    placeholder={mode === "admin" ? "เลือกหรือสร้างแท็ก" : "เลือกแท็ก"}
                    multiple
                    options={availableTags}
                    selectedValues={selectedTags}
                    loading={optionsLoading}
                    noOptionsText={noOptionsText}
                    errorText={fieldErrors.tagIds}
                    onInputChange={(_, value, reason) => {
                      if (
                        reason === "input" ||
                        reason === "clear" ||
                        value === ""
                      )
                        tagOptions.setSearch(value);
                    }}
                    onCreate={mode === "admin" ? (inputValue) => {
                      unsaved.markDirty();
                      void handleCreateTag(inputValue);
                    } : undefined}
                    onSelectMultiple={(nextTags) => {
                      unsaved.markDirty();
                      setSelectedTags(nextTags);
                    }}
                  />
                </div>
              </DashboardSurface>
            </div>

            {/* Primary Column: Page Workspace */}
            <div className="order-2 lg:order-1 lg:col-span-8">
              <DashboardSurface className="h-full">
                {/* Pages */}
                <div
                  id="manga-pages-field"
                  tabIndex={-1}
                  aria-describedby={
                    fieldErrors.pages ? "manga-pages-error" : undefined
                  }
                >
                  <div className="mb-2 flex min-h-[44px] items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[#f4f4f5]">
                      จัดลำดับหน้า · {pageItems.length}
                    </h2>
                    <button
                      type="button"
                      onClick={() => pagesInputRef.current?.click()}
                      className={mediaActionBtnClass}
                    >
                      <ImagePlus className="h-4 w-4" aria-hidden="true" />
                      <span>เพิ่มหน้า</span>
                    </button>
                    <input
                      ref={pagesInputRef}
                      type="file"
                      hidden
                      accept={MANGA_IMAGE_ACCEPT}
                      multiple
                      onChange={handlePagesUpload}
                    />
                  </div>
                  <p className="mb-2 text-xs text-[#a1a1aa]">
                    JPEG, PNG, WebP, GIF, AVIF · ไม่เกิน 4 MiB ต่อรูป
                  </p>

                  {pageItems.length > 0 && (
                    <p className="mb-3 text-xs text-[#9ca3af]">
                      ลากเพื่อเรียงหน้า หรือแก้เลขแล้วกด Enter
                    </p>
                  )}

                  <DndContext
                    sensors={sensors}
                    collisionDetection={closestCenter}
                    onDragEnd={handleDragEnd}
                  >
                    <SortableContext
                      items={pageItems.map((p) => p.id)}
                      strategy={rectSortingStrategy}
                    >
                      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,192px),1fr))] items-start gap-3 lg:max-h-[max(580px,calc(100dvh-280px))] lg:overflow-y-auto lg:[scrollbar-gutter:stable]">
                        {pageItems.map((item, index) => (
                          <SortableItem
                            key={item.id}
                            id={item.id}
                            src={item.preview}
                            index={index}
                            total={pageItems.length}
                            onMove={(to) => {
                              unsaved.markDirty();
                              setPageItems((items) =>
                                arrayMove(items, index, to)
                              );
                            }}
                            onRemove={() => {
                              unsaved.markDirty();
                              handleRemovePage(item.id);
                            }}
                            onPreview={() =>
                              setPreviewPage({
                                src: item.preview,
                                title: `หน้า ${index + 1}`,
                              })
                            }
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>

                  {fieldErrors.pages && (
                    <p
                      id="manga-pages-error"
                      role="alert"
                      className="mt-2 text-sm text-[#f87171]"
                    >
                      {fieldErrors.pages}
                    </p>
                  )}

                  {pageItems.length === 0 && (
                    <div className="rounded-xl border border-dashed border-white/10 p-8 text-center text-[#a1a1aa]">
                      <p className="text-sm">
                        เริ่มจากเพิ่มภาพหน้าอ่าน แล้วตรวจและเรียงภาพในพื้นที่นี้
                      </p>
                    </div>
                  )}
                </div>

                {/* Cover Image */}
                <div
                  id="manga-cover-field"
                  tabIndex={-1}
                  aria-describedby={
                    fieldErrors.coverImage ? "manga-cover-error" : undefined
                  }
                  className="mt-8 border-t border-white/[0.08] pt-6"
                >
                  {fieldErrors.coverImage && (
                    <p
                      id="manga-cover-error"
                      role="alert"
                      className="mb-2 text-sm text-[#f87171]"
                    >
                      {fieldErrors.coverImage}
                    </p>
                  )}
                  <h3 className="mb-3 text-base font-bold text-[#f4f4f5]">
                    รูปปกเรื่อง
                  </h3>

                  <input
                    ref={coverInputRef}
                    type="file"
                    hidden
                    accept={MANGA_IMAGE_ACCEPT}
                    onChange={handleCoverUpload}
                  />

                  {!coverItem ? (
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      className={cn(
                        mediaActionBtnClass,
                        "h-[120px] w-full flex-col gap-2 border-dashed"
                      )}
                    >
                      <ImagePlus
                        className="h-9 w-9 opacity-60"
                        aria-hidden="true"
                      />
                      <span>เลือกรูปปก</span>
                    </button>
                  ) : (
                    <div className="relative mx-auto w-full max-w-[220px] overflow-hidden rounded-[10px] border border-white/[0.08] shadow-[0_16px_30px_rgba(0,0,0,0.24)]">
                      <button
                        type="button"
                        aria-label="ดูตัวอย่างรูปปก"
                        onClick={() =>
                          setPreviewPage({
                            src: coverItem.preview,
                            title: "รูปปกเรื่อง",
                          })
                        }
                        className="block w-full cursor-zoom-in border-0 bg-[#26262c] p-0 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#d97706]"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={coverItem.preview}
                          alt="รูปปกเรื่อง"
                          className="block aspect-[3/4] w-full object-contain"
                        />
                      </button>
                      <button
                        type="button"
                        aria-label="Remove cover image"
                        onClick={() => {
                          unsaved.markDirty();
                          handleRemoveCover();
                        }}
                        className="absolute top-1.5 right-1.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-red-200/25 bg-red-600/85 text-white transition hover:bg-red-700"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}

                  <p className="mt-2.5 text-xs text-[#a1a1aa]">
                    เลือกเพื่อดูตัวอย่างก่อน อัปโหลดเมื่อบันทึก · ไม่เกิน 4 MiB
                    ต่อรูป
                  </p>

                  {coverItem && (
                    <button
                      type="button"
                      onClick={() => coverInputRef.current?.click()}
                      className={cn(mediaActionBtnClass, "mt-2")}
                    >
                      เปลี่ยนรูปปก
                    </button>
                  )}
                </div>
              </DashboardSurface>
            </div>
          </div>

          {/* Bottom Submit Bar */}
          <div className="mt-6 flex min-h-[64px] items-center justify-end gap-4">
            <p className="text-sm text-[#a1a1aa]">
              {unsaved.dirty ? "มีการเปลี่ยนแปลงที่ยังไม่ได้บันทึก" : ""}
            </p>
            <button
              type="submit"
              disabled={isSubmitting || cacheRefreshPending || retryCount > 0}
              className={dashboardPrimaryButtonClass}
            >
              {isSubmitting ? "กำลังบันทึก…" : mode === "submission" ? primaryActionLabel : "บันทึกข้อมูล"}
            </button>
          </div>
        </fieldset>
      </FormRoot>

      {/* Schedule Publication Dialog */}
      {mode === "admin" && (
        <MangaDialog
          open={scheduleDialogOpen}
          onClose={() => {
            if (!isSubmitting) setScheduleDialogOpen(false);
          }}
          onExited={() => {
            const field = pendingInvalidField.current;
            pendingInvalidField.current = null;
            if (field) focusInvalidField(field);
          }}
          maxWidth="sm"
          aria-labelledby="publication-dialog-title"
        >
          <div className="border-b border-white/[0.08] px-6 py-4">
            <h2
              id="publication-dialog-title"
              className="text-lg font-bold text-[#f4f4f5]"
            >
              {isScheduledManga ? "จัดการเวลาเผยแพร่" : "ตั้งเวลาเผยแพร่"}
            </h2>
          </div>

          <div className="overflow-y-auto px-6 py-5">
            {error && (
              <Alert severity="error" className="mb-4">
                {error}
              </Alert>
            )}
            <p className="mb-3 text-sm text-[#a1a1aa]">
              บันทึกข้อมูลเรื่องพร้อมกำหนดเวลาเผยแพร่ โดยใช้เขตเวลาของคุณ
            </p>
            {manga && !storedIsHidden && (
              <p className="mb-2 text-sm text-[#a1a1aa]">
                การตั้งเวลาใหม่จะซ่อนเรื่องนี้จนกว่าจะถึงกำหนด
              </p>
            )}
            <p
              className="mb-2 min-h-[24px] text-sm text-[#a1a1aa]"
              aria-live="polite"
            >
              เขตเวลา: {adminTimeZone || "กำลังตรวจสอบ..."} ·
              เวลาระบบที่ตรวจสอบล่าสุด:{" "}
              {serverTime
                ? new Date(serverTime).toLocaleString("th-TH", {
                    timeZone: adminTimeZone || undefined,
                  })
                : "กำลังอ่าน..."}
            </p>
            {isScheduledManga && storedScheduledAt && (
              <p className="mb-2 text-sm text-[#f59e0b]">
                กำหนดเดิม:{" "}
                {adminTimeZone
                  ? new Date(storedScheduledAt).toLocaleString("th-TH", {
                      timeZone: adminTimeZone,
                    })
                  : "กำลังอ่าน..."}{" "}
                ({adminTimeZone || "..."})
              </p>
            )}
            {clockError && (
              <Alert severity="warning" className="mb-3">
                อ่านเวลาระบบไม่สำเร็จ กดอัปเดตเวลาระบบเพื่อลองอีกครั้ง
              </Alert>
            )}

            <div className="mt-3 flex flex-col gap-3 sm:items-start">
              <div className="w-full min-w-0">
                <label
                  htmlFor="scheduled-publish-at"
                  className="mb-1.5 block text-xs font-semibold text-[#a1a1aa]"
                >
                  วันและเวลาเผยแพร่
                </label>
                <input
                  ref={scheduleInputRef}
                  id="scheduled-publish-at"
                  type="datetime-local"
                  autoFocus
                  value={scheduledLocalTime}
                  onChange={(event) =>
                    setScheduledLocalTime(event.target.value)
                  }
                  disabled={isSubmitting}
                  className={cn(
                    dashboardTextFieldClass,
                    fieldErrors.scheduledPublishAt && "border-[#ef4444]"
                  )}
                />
                <p
                  className={cn(
                    "mt-1 text-xs",
                    fieldErrors.scheduledPublishAt
                      ? "text-[#f87171]"
                      : "text-[#71717a]"
                  )}
                >
                  {fieldErrors.scheduledPublishAt ||
                    (fromLocalPublicationInput(scheduledLocalTime)
                      ? `เวลาที่เลือก: ${new Date(fromLocalPublicationInput(scheduledLocalTime)!).toLocaleString("th-TH", { timeZoneName: "shortOffset" })}`
                      : "ตรวจคิวทุกนาที อาจคลาดเคลื่อนตามการประมวลผล")}
                </p>
              </div>
              <button
                type="button"
                disabled={isSubmitting}
                onClick={() => setClockRefresh((value) => value + 1)}
                className={cn(dashboardGhostButtonClass, "min-h-[44px]")}
              >
                อัปเดตเวลาระบบ
              </button>
            </div>
          </div>

          <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.08] px-6 py-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setScheduleDialogOpen(false)}
              className={dashboardGhostButtonClass}
            >
              ปิด
            </button>
            {isScheduledManga && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={(event) => void handleSubmit(event, "draft")}
                className={dashboardSecondaryButtonClass}
              >
                ยกเลิกเวลาและเก็บเป็นฉบับร่าง
              </button>
            )}
            <button
              type="button"
              disabled={isSubmitting || !adminTimeZone}
              onClick={(event) => void handleSubmit(event, "schedule")}
              className={dashboardPrimaryButtonClass}
            >
              {isSubmitting
                ? "กำลังบันทึก..."
                : isScheduledManga
                  ? "ยืนยันเปลี่ยนเวลา"
                  : "ยืนยันตั้งเวลาเผยแพร่"}
            </button>
          </div>
        </MangaDialog>
      )}

      {/* Immediate Publish Confirmation Dialog for Scheduled Manga */}
      {mode === "admin" && (
        <MangaDialog
          open={publishNowConfirmOpen}
          onClose={() => {
            if (!isSubmitting) setPublishNowConfirmOpen(false);
          }}
          maxWidth="sm"
          aria-labelledby="form-publish-now-title"
        >
          <div className="border-b border-white/[0.08] px-6 py-4">
            <h2
              id="form-publish-now-title"
              className="text-lg font-bold text-[#f4f4f5]"
            >
              เผยแพร่ทันที?
            </h2>
          </div>
          <div className="px-6 py-5 break-words">
            <p className="font-medium text-[#f4f4f5]">{title || manga?.title}</p>
            <p className="mt-2 text-sm text-[#a1a1aa]">
              เรื่องนี้ตั้งเวลาเผยแพร่ไว้
              การยืนยันจะยกเลิกกำหนดเวลาและเผยแพร่ทันที
            </p>
          </div>
          <div className="flex flex-wrap justify-end gap-2 border-t border-white/[0.08] px-6 py-4">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => setPublishNowConfirmOpen(false)}
              className={dashboardGhostButtonClass}
            >
              ยกเลิก
            </button>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={(event) => void handleSubmit(event, "publish")}
              className={dashboardPrimaryButtonClass}
            >
              {isSubmitting ? "กำลังบันทึก..." : "เผยแพร่ทันที"}
            </button>
          </div>
        </MangaDialog>
      )}

      {/* Notification Modal */}
      <NotificationModal
        open={notificationOpen}
        onClose={handleCloseNotification}
        type={notificationType}
        title={notificationTitle}
        message={notificationMessage}
        primaryAction={
          cacheRefreshPending
            ? { label: "กลับไปอัปเดตแคช", onClick: handleCloseNotification }
            : notificationType === "success"
              ? {
                  label: "ไปที่รายการ",
                  onClick: handleGoToList,
                }
              : {
                  label: "ปิด",
                  onClick: handleCloseNotification,
                }
        }
      />

      {/* Fullscreen Page / Cover Preview Dialog */}
      <MangaDialog
        open={Boolean(previewPage)}
        onClose={handleClosePreview}
        fullScreen
      >
        <div className="relative h-screen overflow-hidden bg-black/78">
          <div className="absolute top-[18px] left-5 z-[3] flex items-center gap-2 rounded-xl border border-white/10 bg-black/45 px-3 py-2">
            <span className="text-sm font-bold text-[#f4f4f5]">
              {previewPage?.title || ""}
            </span>
            <span className="text-xs text-[#9ca3af] tabular-nums">
              {Math.round(previewZoom * 100)}%
            </span>
          </div>

          <div className="absolute top-[18px] right-5 z-[3] flex items-center gap-2">
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label="ย่อภาพ"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/45 text-[#fafafa] transition hover:bg-black/80"
            >
              <ZoomOut className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label="ขยายภาพ"
              className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-black/45 text-[#fafafa] transition hover:bg-black/80"
            >
              <ZoomIn className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleClosePreview}
              aria-label="ปิดตัวอย่างภาพ"
              className="inline-flex h-[42px] w-[42px] cursor-pointer items-center justify-center rounded-full border border-red-200/25 bg-red-600/90 text-white transition hover:bg-red-700"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div
            onWheel={handlePreviewWheel}
            className={cn(
              "flex h-full w-full items-center justify-center p-4 md:p-8",
              previewZoom > 1 ? "overflow-auto" : "overflow-hidden"
            )}
          >
            {previewPage ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewPage.src}
                alt={previewPage.title}
                style={{
                  width: previewZoom > 1 ? `${previewZoom * 100}%` : "auto",
                  maxWidth: previewZoom > 1 ? "none" : "100%",
                  maxHeight: previewZoom > 1 ? "none" : "100%",
                  transform:
                    previewZoom <= 1 ? `scale(${previewZoom})` : "none",
                  transformOrigin: "center center",
                }}
                className="block h-auto object-contain"
              />
            ) : null}
          </div>
        </div>
      </MangaDialog>

      {/* Floating Upload Progress */}
      {uploadFiles.length > 0 && (
        <UploadProgress files={uploadFiles} onRetry={handleRetryUpload} />
      )}
    </>
  );
}
