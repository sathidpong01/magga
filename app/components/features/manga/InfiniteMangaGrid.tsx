"use client";

import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { ChevronDown } from "lucide-react";
import MangaCard, { MangaWithDetails } from "./MangaCard";
import { AdCard } from "@/app/components/features/ads";
import { useAds } from "@/app/components/features/ads/AdsProvider";
import EmptyState from "@/app/components/ui/EmptyState";
import { Alert, MaggaGlassButton, Spinner } from "@/app/components/ui/primitives";
import { useSession } from "@/lib/auth-client";
import { adDeviceClass } from "@/lib/advertisements";
import { appendUniqueMangas, buildMangaPageQuery } from "@/lib/manga-query";
import { cn } from "@/lib/cn";
import {
  consumeBrowseReturn,
  getBrowseSnapshot,
  isBrowseReturn,
  saveBrowseSnapshot,
} from "@/lib/browse-restoration";

interface Ad {
  id: string;
  type: string;
  title: string;
  imageUrl: string;
  linkUrl?: string | null;
  linkUrls?: string[] | null;
  content?: string | null;
  repeatCount?: number;
  targetDevice?: string;
}

interface InfiniteMangaGridProps {
  initialMangas: MangaWithDetails[];
  initialHasMore: boolean;
  ads?: Ad[];
  pageSize?: number;
  search?: string;
  categoryId?: string;
  tags?: string[];
  sort?: string;
  author?: string;
}

export default function InfiniteMangaGrid({
  initialMangas,
  initialHasMore,
  pageSize = 12,
  search,
  categoryId,
  tags,
  sort,
  author,
}: InfiniteMangaGridProps) {
  const { getAdsByPlacement } = useAds();
  const ads = getAdsByPlacement("grid");
  const { data: session, isPending: isSessionPending } = useSession();
  const [blockedTagIds, setBlockedTagIds] = useState<string[]>([]);
  const [mangas, setMangas] = useState<MangaWithDetails[]>(initialMangas);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(initialHasMore);
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState("");

  const listGeneration = useRef(0);
  const activeListRequest = useRef<AbortController | null>(null);
  const actorId = session?.user?.id;
  const scope = buildMangaPageQuery({
    page: 1,
    pageSize,
    search,
    author,
    categoryId,
    tagNames: tags,
    sort,
  }).toString();
  const snapshot = useRef({ mangas, page, hasMore });
  snapshot.current = { mangas, page, hasMore };
  const storageScope = `${actorId || "guest"}:${scope}`;

  useEffect(() => {
    if (isSessionPending) return;
    let savedForNavigation = false;
    const save = () => {
      if (isBrowseReturn()) return;
      try {
        saveBrowseSnapshot(sessionStorage, storageScope, {
          ...snapshot.current,
          scrollY: window.scrollY,
          timestamp: Date.now(),
        });
      } catch {
        /* Optional browser cache. */
      }
    };
    const onClick = (event: MouseEvent) => {
      if ((event.target as Element)?.closest?.("a[href]")) {
        save();
        savedForNavigation = true;
      }
    };
    document.addEventListener("click", onClick, true);
    window.addEventListener("pagehide", save);
    return () => {
      if (!savedForNavigation) save();
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("pagehide", save);
    };
  }, [storageScope, isSessionPending]);

  useEffect(() => {
    const controller = new AbortController();
    setBlockedTagIds([]);
    if (isSessionPending || !actorId) return () => controller.abort();
    fetch("/api/user/blocked-tags", {
      signal: controller.signal,
      cache: "no-store",
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data) => {
        if (controller.signal.aborted) return;
        setBlockedTagIds(
          Array.isArray(data?.blockedTags)
            ? data.blockedTags.flatMap((tag: { tagId?: unknown }) =>
                typeof tag.tagId === "string" ? [tag.tagId] : [],
              )
            : [],
        );
      })
      .catch(() => {
        if (!controller.signal.aborted) setBlockedTagIds([]);
      });
    return () => controller.abort();
  }, [isSessionPending, actorId]);

  const filteredMangas = useMemo(
    () =>
      blockedTagIds.length === 0
        ? mangas
        : mangas.filter(
            (manga) => !manga.tags.some((tag) => blockedTagIds.includes(tag.id)),
          ),
    [blockedTagIds, mangas]
  );

  useEffect(() => {
    listGeneration.current++;
    activeListRequest.current?.abort();
    activeListRequest.current = null;
    setMangas(appendUniqueMangas([], initialMangas));
    setPage(1);
    setHasMore(initialHasMore);
    setLoadError("");
    setIsLoading(false);
    let cancelled = false;
    if (!isSessionPending && isBrowseReturn()) {
      let saved;
      try {
        saved = getBrowseSnapshot(sessionStorage, storageScope);
      } catch {
        /* Disabled storage. */
      }
      if (saved) {
        const restored = saved;
        const controller = new AbortController();
        activeListRequest.current = controller;
        const params = new URLSearchParams();
        restored.mangas.forEach((item) => params.append("id", item.id));
        void fetch(`/api/manga/restore?${params}`, {
          signal: controller.signal,
          cache: "no-store",
        })
          .then((response) => (response.ok ? response.json() : null))
          .then((data) => {
            if (cancelled || !Array.isArray(data?.mangas)) return;
            consumeBrowseReturn();
            setMangas(data.mangas);
            setPage(restored.page);
            setHasMore(restored.hasMore);
            requestAnimationFrame(() =>
              requestAnimationFrame(() => {
                if (!cancelled)
                  window.scrollTo({
                    top: restored.scrollY,
                    behavior: "instant",
                  });
              }),
            );
          })
          .catch(() => {})
          .finally(() => {
            if (activeListRequest.current === controller)
              activeListRequest.current = null;
          });
      }
    }
    return () => {
      cancelled = true;
      activeListRequest.current?.abort();
    };
  }, [initialMangas, initialHasMore, scope, storageScope, isSessionPending]);

  const fetchMore = useCallback(async () => {
    // A synchronous lock also covers double-clicks before React re-renders.
    if (activeListRequest.current || !hasMore) return;
    const controller = new AbortController();
    activeListRequest.current = controller;
    const generation = listGeneration.current;
    const nextPage = page + 1;
    setIsLoading(true);
    setLoadError("");
    try {
      // All pages use the same public dataset; blocked tags are filtered locally.
      const params = new URLSearchParams(scope);
      params.set("page", String(nextPage));
      const response = await fetch(`/api/manga/list?${params}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!response.ok) throw new Error("Failed to fetch");
      const data = await response.json();
      if (!Array.isArray(data.mangas) || typeof data.hasMore !== "boolean")
        throw new Error("Invalid list response");
      if (controller.signal.aborted || generation !== listGeneration.current)
        return;
      setMangas((previous) => appendUniqueMangas(previous, data.mangas));
      setPage(nextPage);
      setHasMore(data.hasMore);
    } catch {
      if (!controller.signal.aborted && generation === listGeneration.current) {
        setLoadError("โหลดรายการเพิ่มเติมไม่ได้ กรุณาลองใหม่อีกครั้ง");
      }
    } finally {
      if (activeListRequest.current === controller)
        activeListRequest.current = null;
      if (!controller.signal.aborted && generation === listGeneration.current)
        setIsLoading(false);
    }
  }, [page, hasMore, scope]);

  // สร้าง items พร้อม ads แทรก
  const itemsWithAds = useMemo(() => {
    if (ads.length === 0) {
      return filteredMangas.map((manga) => ({
        type: "manga" as const,
        data: manga,
      }));
    }

    // ขยาย ads ตาม repeatCount
    const expandedAds: Ad[] = [];
    ads.forEach((ad) => {
      const count = ad.repeatCount || 1;
      for (let i = 0; i < count; i++) {
        expandedAds.push(ad);
      }
    });

    const items: Array<
      | { type: "manga"; data: MangaWithDetails }
      | { type: "ad"; data: Ad; index: number }
    > = [];

    let mangaIndex = 0;
    let adIndex = 0;
    let totalIndex = 0;

    while (mangaIndex < filteredMangas.length) {
      // แทรก ad ที่ตำแหน่ง 9, 19, 29... (ทุกๆ 10 หลังจากเริ่ม)
      if (
        adIndex < expandedAds.length &&
        totalIndex > 0 &&
        (totalIndex + 1) % 10 === 0
      ) {
        items.push({ type: "ad", data: expandedAds[adIndex], index: adIndex });
        adIndex++;
      } else {
        items.push({ type: "manga", data: filteredMangas[mangaIndex] });
        mangaIndex++;
      }
      totalIndex++;
    }

    return items;
  }, [ads, filteredMangas]);

  const hiddenByBlockedTags = mangas.length > 0 && filteredMangas.length === 0;
  const estimatedRows = Math.min(Math.ceil(itemsWithAds.length / 4), 3);

  return (
    <>
      {!isLoading && hiddenByBlockedTags && (
        <EmptyState
          title="รายการทั้งหมดถูกซ่อนตามแท็กที่คุณบล็อก"
          description="คุณสามารถปรับรายการแท็กที่บล็อกได้ในหน้าตั้งค่าบัญชี"
          showClearFilters={false}
          actionHref="/settings"
          actionLabel="จัดการแท็กที่บล็อก"
        />
      )}
      {!isLoading && mangas.length === 0 && <EmptyState />}
      {/* Reserve realistic row height to avoid CLS without leaving giant voids on small result sets */}
      <div
        className="grid grid-cols-2 content-start gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 lg:gap-6"
        style={{ minHeight: estimatedRows > 0 ? estimatedRows * 360 : 0 }}
      >
        {itemsWithAds.map((item, index) => (
          <div
            key={
              item.type === "manga"
                ? item.data.id
                : `ad-${item.data.id}-${item.index}`
            }
            className={cn(
              "min-w-0",
              item.type === "ad" && adDeviceClass(item.data.targetDevice)
            )}
          >
            {item.type === "manga" ? (
              <MangaCard manga={item.data} priority={index < 4} />
            ) : (
              <AdCard ad={item.data} />
            )}
          </div>
        ))}
      </div>

      {loadError && (
        <Alert
          severity="error"
          className="my-4"
          action={
            <button
              type="button"
              disabled={isLoading}
              onClick={fetchMore}
              className="min-h-[36px] cursor-pointer rounded-lg border border-red-400/30 px-3 text-xs font-semibold text-red-100 transition hover:bg-red-500/20 disabled:cursor-not-allowed disabled:opacity-40"
            >
              ลองใหม่
            </button>
          }
        >
          {loadError}
        </Alert>
      )}
      {/* Load More button */}
      {hasMore && (
        <div className="flex justify-center py-8">
          <MaggaGlassButton
            tone="neutral"
            size="md"
            onClick={fetchMore}
            disabled={isLoading}
            icon={
              isLoading ? (
                <Spinner size={18} />
              ) : (
                <ChevronDown className="h-4 w-4" />
              )
            }
            iconPosition="start"
            className="rounded-lg border-magga-gold/35 bg-transparent px-8 font-medium text-magga-gold hover:border-magga-gold hover:bg-magga-gold/15 hover:text-white"
          >
            {isLoading ? "กำลังโหลด..." : "โหลดเพิ่มเติม"}
          </MaggaGlassButton>
        </div>
      )}
    </>
  );
}
