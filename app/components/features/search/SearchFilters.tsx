"use client";

import { useState, useEffect, useCallback, useId, useRef, useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronDown,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import type { InferSelectModel } from "drizzle-orm";
import type { categories, tags } from "@/db/schema";
import {
  Chip,
  MaggaGlassButton,
  maggaSelectClass,
} from "@/app/components/ui/primitives";
import { buildSearchFilterUrl, normalizeMangaSort } from "@/lib/manga-query";
import { cn } from "@/lib/cn";

type Category = InferSelectModel<typeof categories>;
type Tag = InferSelectModel<typeof tags>;

type Props = {
  categories: Category[];
  tags: Tag[];
};

type SearchItem = {
  id: string;
  slug: string;
  title: string;
  coverImage: string;
  authorName: string;
  category: string;
};

export default function SearchFilters({ categories, tags }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [expanded, setExpanded] = useState(false);

  // Generate stable IDs to prevent hydration mismatch
  const categorySelectId = useId();
  const sortSelectId = useId();
  const searchInputId = useId();
  const searchListboxId = useId();
  const tagsInputId = useId();
  const tagsListboxId = useId();
  const filterPanelId = useId();

  const urlKey = searchParams.toString();
  const currentAuthor = searchParams.get("author");
  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const categoryUnavailable =
    category !== "all" && !categories.some((item) => item.name === category);
  const [sort, setSort] = useState<string>(
    normalizeMangaSort(searchParams.get("sort"))
  );
  const [selectedTags, setSelectedTags] = useState<Tag[]>(() =>
    tags.filter((tag) => searchParams.getAll("tags").includes(tag.name))
  );
  const [searchResults, setSearchResults] = useState<SearchItem[]>([]);
  const [inputValue, setInputValue] = useState(searchParams.get("search") || "");
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [activeSearchIndex, setActiveSearchIndex] = useState(-1);

  const [tagQuery, setTagQuery] = useState("");
  const [tagsOpen, setTagsOpen] = useState(false);
  const [activeTagIndex, setActiveTagIndex] = useState(-1);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const tagsContainerRef = useRef<HTMLDivElement | null>(null);
  const suggestionController = useRef<AbortController | null>(null);
  const suggestionGeneration = useRef(0);
  const composing = useRef(false);
  const lastNavigation = useRef<string | null>(null);

  // The URL is authoritative on initial load and browser Back/Forward.
  useEffect(() => {
    const params = new URLSearchParams(urlKey);
    setSearch(params.get("search") || "");
    setInputValue(params.get("search") || "");
    setCategory(params.get("category") || "all");
    setSort(normalizeMangaSort(params.get("sort")));
    setSelectedTags(
      tags.filter((tag) => params.getAll("tags").includes(tag.name))
    );
    lastNavigation.current = null;
  }, [urlKey, tags]);

  // Close dropdowns on outside click
  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(event.target as Node)
      ) {
        setSearchOpen(false);
        setActiveSearchIndex(-1);
      }
      if (
        tagsContainerRef.current &&
        !tagsContainerRef.current.contains(event.target as Node)
      ) {
        setTagsOpen(false);
        setActiveTagIndex(-1);
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  // Draft typing fetches suggestions only; a committed search changes the page.
  useEffect(() => {
    const generation = ++suggestionGeneration.current;
    const controller = new AbortController();
    suggestionController.current = controller;
    const query = inputValue.trim();
    setSearchError(false);
    setSearchResults([]);
    setActiveSearchIndex(-1);
    setIsSearching(false);
    if (query.length < 2) return () => controller.abort();
    const timer = setTimeout(async () => {
      if (
        controller.signal.aborted ||
        generation !== suggestionGeneration.current
      )
        return;
      setIsSearching(true);
      try {
        const res = await fetch(
          `/api/search?q=${encodeURIComponent(query.slice(0, 200))}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search failed");
        const data = await res.json();
        if (
          !controller.signal.aborted &&
          generation === suggestionGeneration.current
        ) {
          setSearchResults(Array.isArray(data) ? data : []);
        }
      } catch {
        if (
          !controller.signal.aborted &&
          generation === suggestionGeneration.current
        )
          setSearchError(true);
      } finally {
        if (
          !controller.signal.aborted &&
          generation === suggestionGeneration.current
        )
          setIsSearching(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [inputValue]);

  const navigate = useCallback(
    (url: string) => {
      suggestionGeneration.current++;
      suggestionController.current?.abort();
      setIsSearching(false);
      setSearchResults([]);
      setSearchOpen(false);
      setActiveSearchIndex(-1);
      if (lastNavigation.current === url) return;
      lastNavigation.current = url;
      router.push(url);
    },
    [router]
  );

  const applyFilters = useCallback(
    (
      overrides: {
        search?: string;
        category?: string;
        sort?: string;
        tags?: Tag[];
      } = {}
    ) => {
      const nextSearch = overrides.search ?? search;
      setSearch(nextSearch);
      navigate(
        buildSearchFilterUrl({
          search: nextSearch,
          category: overrides.category ?? category,
          sort: overrides.sort ?? sort,
          tagNames: (overrides.tags ?? selectedTags).map((tag) => tag.name),
          author: currentAuthor,
        })
      );
    },
    [search, category, sort, selectedTags, currentAuthor, navigate]
  );

  const commitSearch = () => {
    if (!composing.current) applyFilters({ search: inputValue });
  };

  const handleClearFilters = () => {
    setSearch("");
    setInputValue("");
    setCategory("all");
    setSort("added");
    setSelectedTags([]);
    setTagQuery("");
    navigate("/");
  };

  const handleExpandClick = () => setExpanded((value) => !value);

  const toggleTag = (tag: Tag) => {
    const exists = selectedTags.some((item) => item.id === tag.id);
    const nextTags = exists
      ? selectedTags.filter((item) => item.id !== tag.id)
      : [...selectedTags, tag];
    setSelectedTags(nextTags);
    setTagQuery("");
    applyFilters({ tags: nextTags });
  };

  const filteredTags = useMemo(() => {
    const q = tagQuery.trim().toLowerCase();
    if (!q) return tags;
    return tags.filter((t) => t.name.toLowerCase().includes(q));
  }, [tags, tagQuery]);

  const activeFilterCount =
    (category !== "all" ? 1 : 0) +
    (sort !== "added" ? 1 : 0) +
    selectedTags.length;

  const showSearchDropdown =
    searchOpen &&
    (inputValue.trim().length > 0 ||
      isSearching ||
      searchResults.length > 0 ||
      searchError);

  const sortLabels: Record<string, string> = {
    updated: "อัปเดตล่าสุด",
    added: "เพิ่มล่าสุด",
    az: "ชื่อเรื่อง ก-ฮ",
  };

  return (
    <div className="relative mx-auto mb-7 w-full max-w-[680px]">
      <div
        className={cn(
          "rounded-xl border bg-magga-surface p-2 shadow-magga-card transition-[border-color,box-shadow] duration-200 focus-within:border-magga-gold-border sm:p-2.5",
          expanded ? "border-magga-gold-border" : "border-magga-border"
        )}
      >
        {/* Main Bar: Search Input + Filters Button */}
        <div className="flex items-center gap-2">
          {/* Search Autocomplete Input */}
          <div ref={searchContainerRef} className="relative min-w-0 flex-1">
            <div className="flex min-h-[44px] items-center rounded pl-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-magga-gold-hover">
              <input
                id={searchInputId}
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded={showSearchDropdown}
                aria-controls={showSearchDropdown ? searchListboxId : undefined}
                aria-activedescendant={
                  activeSearchIndex >= 0 && searchResults[activeSearchIndex]
                    ? `${searchListboxId}-opt-${activeSearchIndex}`
                    : undefined
                }
                aria-label={
                  currentAuthor
                    ? `ค้นหาในผลงานของ ${currentAuthor}`
                    : "ค้นหาชื่อเรื่องหรือผู้แต่ง"
                }
                value={inputValue}
                onFocus={() => setSearchOpen(true)}
                onChange={(event) => {
                  setInputValue(event.target.value);
                  setSearchOpen(true);
                }}
                onCompositionStart={() => {
                  composing.current = true;
                }}
                onCompositionEnd={() => {
                  composing.current = false;
                }}
                onKeyDown={(event) => {
                  if (
                    event.key === "Enter" &&
                    (composing.current || event.nativeEvent.isComposing)
                  ) {
                    event.preventDefault();
                    return;
                  }
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    setSearchOpen(true);
                    if (searchResults.length > 0) {
                      setActiveSearchIndex((prev) =>
                        prev < searchResults.length - 1 ? prev + 1 : 0
                      );
                    }
                  } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    if (searchResults.length > 0) {
                      setActiveSearchIndex((prev) =>
                        prev > 0 ? prev - 1 : searchResults.length - 1
                      );
                    }
                  } else if (event.key === "Escape") {
                    setSearchOpen(false);
                    setActiveSearchIndex(-1);
                  } else if (event.key === "Enter") {
                    event.preventDefault();
                    const picked =
                      activeSearchIndex >= 0
                        ? searchResults[activeSearchIndex]
                        : undefined;
                    if (picked) {
                      navigate(`/${encodeURIComponent(picked.slug)}`);
                    } else {
                      commitSearch();
                    }
                  }
                }}
                placeholder={
                  currentAuthor
                    ? `ค้นหาในผลงานของ ${currentAuthor}...`
                    : "ค้นหาเรื่อง / ผู้แต่ง"
                }
                className="w-full min-w-0 bg-transparent py-1.5 text-[0.88rem] text-magga-text placeholder:text-magga-text-muted outline-none"
              />
              {inputValue && (
                <button
                  type="button"
                  aria-label="ล้างคำค้นหา"
                  onClick={() => {
                    setInputValue("");
                    setSearchResults([]);
                    setActiveSearchIndex(-1);
                  }}
                  className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-magga-text-secondary transition hover:text-magga-text"
                >
                  <X aria-hidden="true" className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Search Suggestions Dropdown */}
            {showSearchDropdown && (
              <div
                id={searchListboxId}
                role="listbox"
                className="absolute right-0 left-0 z-50 mt-2 max-h-80 overflow-y-auto rounded-xl border border-white/10 bg-magga-surface py-1 shadow-magga-popover"
              >
                {isSearching ? (
                  <div className="px-4 py-3 text-sm text-magga-text-secondary">
                    กำลังค้นหา...
                  </div>
                ) : searchResults.length > 0 ? (
                  searchResults.map((option, idx) => (
                    <button
                      key={option.id}
                      id={`${searchListboxId}-opt-${idx}`}
                      type="button"
                      role="option"
                      aria-selected={idx === activeSearchIndex}
                      onMouseDown={(event) => event.preventDefault()}
                      onMouseEnter={() => setActiveSearchIndex(idx)}
                      onClick={() =>
                        navigate(`/${encodeURIComponent(option.slug)}`)
                      }
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 px-3 py-2 text-left transition-colors",
                        idx === activeSearchIndex
                          ? "bg-white/[0.08]"
                          : "hover:bg-white/[0.06]"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={option.coverImage}
                        alt={option.title}
                        width={40}
                        height={56}
                        loading="lazy"
                        className="h-[56px] w-[40px] shrink-0 rounded-[6px] bg-[#26262c] object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-sm font-medium text-magga-text">
                          {option.authorName
                            ? `[${option.authorName}] ${option.title}`
                            : option.title}
                        </div>
                        {option.category && (
                          <div className="truncate text-xs text-magga-text-secondary">
                            {option.category}
                          </div>
                        )}
                      </div>
                    </button>
                  ))
                ) : (
                  <div className="px-4 py-3 text-sm text-magga-text-secondary">
                    {searchError
                      ? "ค้นหาไม่สำเร็จ กรุณาลองใหม่"
                      : inputValue.trim().length >= 2
                      ? "ไม่พบผลลัพธ์"
                      : "พิมพ์อย่างน้อย 2 ตัวอักษร"}
                  </div>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            aria-label="ค้นหา"
            onClick={commitSearch}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-lg text-magga-gold transition hover:bg-white/[0.06] hover:text-magga-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
          >
            <Search aria-hidden="true" className="h-5 w-5" />
          </button>

          {/* Filters & tags Button (Tailspace Style) */}
          <button
            type="button"
            aria-controls={filterPanelId}
            aria-expanded={expanded}
            aria-label={expanded ? "ตัวกรอง & แท็ก: ซ่อน" : "ตัวกรอง & แท็ก: เปิด"}
            onClick={handleExpandClick}
            className={cn(
              "inline-flex min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[0.825rem] font-medium whitespace-nowrap transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-magga-gold-hover max-sm:justify-center sm:min-w-[168px] sm:justify-between sm:px-3.5",
              expanded
                ? "border-[#d97706]/35 bg-[#d97706]/15 text-magga-gold-hover"
                : "border-white/[0.08] bg-white/[0.04] text-magga-text-secondary hover:border-[#d97706]/35 hover:bg-[#d97706]/15 hover:text-magga-gold-hover"
            )}
          >
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">ตัวกรอง &amp; แท็ก</span>
            </span>
            {activeFilterCount > 0 && (
              <span className="flex h-[18px] w-[18px] items-center justify-center rounded-full bg-magga-gold text-[0.75rem] font-bold text-black">
                {activeFilterCount}
              </span>
            )}
            <ChevronDown
              aria-hidden="true"
              className={cn(
                "hidden h-4 w-4 shrink-0 transition-transform duration-200 sm:inline-block",
                expanded && "rotate-180"
              )}
            />
          </button>
        </div>

        {/* Smooth Collapsible Panel for Category, Sort, Tags */}
        <div
          id={filterPanelId}
          aria-hidden={!expanded}
          className={cn(
            "grid transition-[grid-template-rows,opacity,visibility] duration-200 ease-out",
            expanded
              ? "visible grid-rows-[1fr] opacity-100"
              : "invisible grid-rows-[0fr] opacity-0"
          )}
        >
          <div className={expanded ? "overflow-visible" : "overflow-hidden"}>
            <div className="mt-2.5 border-t border-white/[0.06] px-1 pt-4 pb-1">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {/* Category */}
                <div>
                  <label
                    id={`${categorySelectId}-label`}
                    htmlFor={categorySelectId}
                    className="mb-1.5 block text-[0.8rem] font-medium text-magga-text-secondary"
                  >
                    หมวดหมู่
                  </label>
                  <select
                    id={categorySelectId}
                    value={category}
                    onChange={(e) => {
                      setCategory(e.target.value);
                      applyFilters({ category: e.target.value });
                    }}
                    className={cn(
                      maggaSelectClass,
                      "min-h-[44px] text-[0.85rem] font-medium"
                    )}
                  >
                    <option value="all">ทั้งหมด</option>
                    {categoryUnavailable && (
                      <option value={category} disabled>
                        ไม่พบหมวดหมู่: {category}
                      </option>
                    )}
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {categoryUnavailable && (
                    <p className="mt-1 text-xs text-magga-gold-hover">
                      ไม่พบหมวดหมู่นี้แล้ว ลองเลือกหมวดอื่นหรือล้างตัวกรองดูนะ
                    </p>
                  )}
                </div>

                {/* Sorting */}
                <div>
                  <label
                    id={`${sortSelectId}-label`}
                    htmlFor={sortSelectId}
                    className="mb-1.5 block text-[0.8rem] font-medium text-magga-text-secondary"
                  >
                    เรียงลำดับ
                  </label>
                  <select
                    id={sortSelectId}
                    value={sort}
                    onChange={(e) => {
                      setSort(e.target.value);
                      applyFilters({ sort: e.target.value });
                    }}
                    className={cn(
                      maggaSelectClass,
                      "min-h-[44px] text-[0.85rem] font-medium"
                    )}
                  >
                    <option value="updated">อัปเดตล่าสุด</option>
                    <option value="added">เพิ่มล่าสุด</option>
                    <option value="az">ชื่อเรื่อง ก-ฮ</option>
                  </select>
                </div>

                {/* Tags */}
                <div ref={tagsContainerRef} className="relative sm:col-span-2">
                  <label
                    id={`${tagsInputId}-label`}
                    htmlFor={tagsInputId}
                    className="mb-1.5 block text-[0.8rem] font-medium text-magga-text-secondary"
                  >
                    แท็ก
                  </label>
                  <div
                    onClick={() => setTagsOpen(true)}
                    className="flex min-h-[44px] flex-wrap items-center gap-1.5 rounded-[10px] border border-magga-border bg-magga-surface-muted px-2.5 py-1.5 transition focus-within:border-magga-gold focus-within:ring-1 focus-within:ring-magga-gold/40 hover:border-white/[0.16]"
                  >
                    {selectedTags.map((tag) => (
                      <span
                        key={tag.id}
                        className="inline-flex items-center gap-1 rounded-[6px] border border-white/10 bg-white/[0.08] px-2 py-0.5 text-xs font-medium text-magga-text"
                      >
                        <span>{tag.name}</span>
                        <button
                          type="button"
                          aria-label={`ลบแท็ก ${tag.name}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            toggleTag(tag);
                          }}
                          className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-magga-text-secondary hover:bg-white/15 hover:text-white"
                        >
                          <X aria-hidden="true" className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                    <input
                      id={tagsInputId}
                      type="text"
                      role="combobox"
                      aria-labelledby={`${tagsInputId}-label`}
                      aria-expanded={tagsOpen}
                      aria-controls={tagsOpen ? tagsListboxId : undefined}
                      aria-activedescendant={
                        tagsOpen && activeTagIndex >= 0 && filteredTags[activeTagIndex]
                          ? `${tagsListboxId}-opt-${activeTagIndex}`
                          : undefined
                      }
                      value={tagQuery}
                      onFocus={() => setTagsOpen(true)}
                      onChange={(event) => {
                        setTagQuery(event.target.value);
                        setActiveTagIndex(-1);
                        setTagsOpen(true);
                      }}
                      onKeyDown={(event) => {
                        if (event.key === "ArrowDown") {
                          event.preventDefault();
                          setTagsOpen(true);
                          if (filteredTags.length > 0) {
                            setActiveTagIndex((prev) =>
                              prev < filteredTags.length - 1 ? prev + 1 : 0
                            );
                          }
                        } else if (event.key === "ArrowUp") {
                          event.preventDefault();
                          if (filteredTags.length > 0) {
                            setActiveTagIndex((prev) =>
                              prev > 0 ? prev - 1 : filteredTags.length - 1
                            );
                          }
                        } else if (
                          event.key === "Enter" &&
                          tagsOpen &&
                          activeTagIndex >= 0 &&
                          filteredTags[activeTagIndex]
                        ) {
                          event.preventDefault();
                          toggleTag(filteredTags[activeTagIndex]);
                        } else if (
                          event.key === "Backspace" &&
                          !tagQuery &&
                          selectedTags.length > 0
                        ) {
                          toggleTag(selectedTags[selectedTags.length - 1]);
                        } else if (event.key === "Escape") {
                          setTagsOpen(false);
                          setActiveTagIndex(-1);
                        }
                      }}
                      placeholder={
                        selectedTags.length === 0 ? "เลือกแท็กที่ต้องการ..." : ""
                      }
                      className="min-w-[120px] flex-1 bg-transparent py-1 text-sm text-magga-text placeholder:text-magga-text-muted outline-none"
                    />
                    <button
                      type="button"
                      aria-label={tagsOpen ? "ซ่อนรายการแท็ก" : "แสดงรายการแท็ก"}
                      onClick={(event) => {
                        event.stopPropagation();
                        setTagsOpen((open) => !open);
                      }}
                      className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-magga-text-secondary hover:bg-white/[0.06] hover:text-magga-text"
                    >
                      <ChevronDown
                        aria-hidden="true"
                        className={cn(
                          "h-4 w-4 transition-transform duration-150",
                          tagsOpen && "rotate-180"
                        )}
                      />
                    </button>
                  </div>

                  {tagsOpen && (
                    <div
                      id={tagsListboxId}
                      role="listbox"
                      aria-multiselectable="true"
                      className="absolute right-0 left-0 z-50 mt-1.5 max-h-56 overflow-y-auto rounded-xl border border-white/10 bg-magga-surface py-1 shadow-magga-popover"
                    >
                      {filteredTags.length === 0 ? (
                        <div className="px-3.5 py-2.5 text-sm text-magga-text-secondary">
                          ไม่พบแท็กที่ตรงกัน
                        </div>
                      ) : (
                        filteredTags.map((tag, idx) => {
                          const isSelected = selectedTags.some(
                            (item) => item.id === tag.id
                          );
                          return (
                            <button
                              key={tag.id}
                              id={`${tagsListboxId}-opt-${idx}`}
                              type="button"
                              role="option"
                              aria-selected={isSelected}
                              onMouseDown={(event) => event.preventDefault()}
                              onMouseEnter={() => setActiveTagIndex(idx)}
                              onClick={() => toggleTag(tag)}
                              className={cn(
                                "flex min-h-[40px] w-full cursor-pointer items-center justify-between px-3.5 py-1.5 text-left text-sm transition-colors",
                                isSelected
                                  ? "bg-magga-gold-soft text-magga-gold-hover"
                                  : idx === activeTagIndex
                                    ? "bg-white/[0.08] text-magga-text"
                                    : "text-magga-text hover:bg-white/[0.06]"
                              )}
                            >
                              <span>{tag.name}</span>
                              {isSelected && (
                                <Check aria-hidden="true" className="h-4 w-4 shrink-0" />
                              )}
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                {(search ||
                  category !== "all" ||
                  selectedTags.length > 0 ||
                  sort !== "added") && (
                  <div className="mt-1 flex justify-end gap-2 sm:col-span-2">
                    <MaggaGlassButton
                      tone="neutral"
                      size="sm"
                      onClick={handleClearFilters}
                      className="rounded-md border-magga-border bg-transparent text-[0.8rem] text-magga-text-secondary hover:border-magga-gold hover:bg-magga-gold-soft hover:text-magga-text"
                    >
                      ล้างตัวกรอง
                    </MaggaGlassButton>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Active Filter Summary Chips when filter panel is collapsed */}
      {activeFilterCount > 0 && !expanded && (
        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 px-1">
          {category !== "all" && (
            <Chip
              tone="gold"
              label={`หมวดหมู่: ${category}`}
              onDelete={() => {
                setCategory("all");
                applyFilters({ category: "all" });
              }}
            />
          )}
          {sort !== "added" && (
            <Chip
              tone="default"
              label={`เรียง: ${sortLabels[sort] ?? sort}`}
              onDelete={() => {
                setSort("added");
                applyFilters({ sort: "added" });
              }}
            />
          )}
          {selectedTags.map((tag) => (
            <Chip
              key={tag.id}
              tone="default"
              label={`#${tag.name}`}
              onDelete={() => toggleTag(tag)}
            />
          ))}
          <button
            type="button"
            onClick={handleClearFilters}
            className="ml-auto cursor-pointer rounded px-2 py-1 text-xs font-medium text-magga-text-secondary transition hover:text-magga-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
          >
            ล้างทั้งหมด
          </button>
        </div>
      )}
    </div>
  );
}
