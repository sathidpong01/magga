"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { ChevronLeft, ChevronRight, LogOut, Menu, X } from "lucide-react";
import { signOutAndSync } from "@/lib/auth-client";
import { cn } from "@/lib/cn";
import { Avatar, Divider, Portal, Tooltip } from "@/app/components/ui/primitives";
import { useToast } from "@/app/contexts/ToastContext";

export interface SidebarItem {
  text: string;
  href: string;
  icon: ReactNode;
}

interface CollapsibleSidebarProps {
  title: string;
  items: SidebarItem[];
  bottomItems?: SidebarItem[];
  storageKey?: string;
  session?: {
    user?: {
      name?: string | null;
      email?: string | null;
      image?: string | null;
    } | null;
  } | null;
  banned?: boolean;
}

const EXPANDED_WIDTH = 272;
const COLLAPSED_WIDTH = 64;
const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

export default function CollapsibleSidebar({
  title,
  items,
  bottomItems = [],
  storageKey = "sidebar-collapsed",
  session = null,
  banned = false,
}: CollapsibleSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { showError, showSuccess } = useToast();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const drawerRef = useRef<HTMLDivElement | null>(null);
  const mobileOpenerRef = useRef<HTMLElement | null>(null);
  const pendingDrawerFocus = useRef(false);

  // Load collapsed state and track mobile breakpoint (matches Tailwind md: 768px)
  useEffect(() => {
    setMounted(true);
    try {
      const stored = localStorage.getItem(storageKey);
      if (stored !== null) {
        const collapsed = stored === "true";
        setIsCollapsed(collapsed);
        document.documentElement.dataset.maggaSidebarCollapsed = String(collapsed);
      }
    } catch {
      /* Ignore storage access errors in restricted/private contexts. */
    }

    const mq = window.matchMedia("(max-width: 767.95px)");
    setIsMobile(mq.matches);
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [storageKey]);

  // Close mobile drawer on navigation
  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  // Lock body scroll, manage focus trap/restoration, and close on Escape when mobile drawer is open
  useEffect(() => {
    if (!mobileOpen) {
      pendingDrawerFocus.current = false;
      return;
    }
    const prevOverflow = document.body.style.overflow;
    mobileOpenerRef.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    pendingDrawerFocus.current = true;
    document.body.style.overflow = "hidden";

    const focusDrawer = () => {
      const drawer = drawerRef.current;
      if (!drawer || !pendingDrawerFocus.current) return;
      pendingDrawerFocus.current = false;
      if (drawer.contains(document.activeElement)) return;
      const focusables = Array.from(
        drawer.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      );
      (focusables[0] ?? drawer).focus({ preventScroll: true });
    };
    focusDrawer();
    const timer = window.setTimeout(focusDrawer, 0);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
        return;
      }
      if (event.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
        );
        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
      if (mobileOpenerRef.current?.isConnected) {
        mobileOpenerRef.current.focus({ preventScroll: true });
      }
    };
  }, [mobileOpen]);

  const toggleSidebar = () => {
    const newState = !isCollapsed;
    setIsCollapsed(newState);
    try {
      localStorage.setItem(storageKey, String(newState));
    } catch {
      /* Ignore storage access errors in restricted/private contexts. */
    }
    document.documentElement.dataset.maggaSidebarCollapsed = String(newState);
  };

  const isActive = (href: string) => {
    if (href === "/" || href === "/dashboard" || href === "/dashboard/admin") {
      return pathname === href;
    }
    return pathname.startsWith(href);
  };

  const handleSignOut = async () => {
    try {
      await signOutAndSync();
      showSuccess("ออกจากระบบสำเร็จ");
      router.push("/");
      router.refresh();
    } catch (error) {
      showError(
        error instanceof Error ? error.message : "ออกจากระบบไม่สำเร็จ"
      );
    }
  };

  // Prevent hydration mismatch
  if (!mounted) {
    return (
      <div
        aria-hidden="true"
        className="magga-dashboard-sidebar-slot hidden min-h-screen w-[296px] shrink-0 bg-[#141416] md:block"
      />
    );
  }

  const sidebarWidth = isCollapsed ? COLLAPSED_WIDTH : EXPANDED_WIDTH;
  const showExpanded = isMobile || !isCollapsed;

  const sidebarContent = (
    <aside
      style={{
        width: isMobile ? EXPANDED_WIDTH : sidebarWidth,
        minWidth: isMobile ? EXPANDED_WIDTH : sidebarWidth,
      }}
      className={cn(
        "flex flex-col overflow-hidden bg-[#16171a] p-3 backdrop-blur-[18px] transition-[width,min-width] duration-200 ease-out",
        isMobile
          ? "h-full"
          : "h-[calc(100vh-24px)] rounded-[12px] border border-white/[0.08] shadow-[0_8px_32px_rgba(0,0,0,0.35)]"
      )}
    >
      {/* Header */}
      <div
        className={cn(
          "mb-2 flex min-h-[52px] items-center",
          showExpanded ? "justify-between px-1.5" : "justify-center px-0"
        )}
      >
        {showExpanded && (
          <h2 className="overflow-hidden text-[1.05rem] font-bold whitespace-nowrap text-[#f4f4f5]">
            {title}
          </h2>
        )}
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="ปิดเมนู"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/[0.04] text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : (
          <Tooltip title={isCollapsed ? "ขยาย" : "ย่อ"}>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={isCollapsed ? "ขยายแถบด้านข้าง" : "ย่อแถบด้านข้าง"}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg bg-white/[0.04] text-[#a1a1aa] transition hover:bg-white/[0.08] hover:text-white"
            >
              {isCollapsed ? (
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </Tooltip>
        )}
      </div>

      <Divider className="mb-2" />

      {/* Main Menu Items - scrollable */}
      <nav aria-label="เมนูจัดการระบบ" className="flex flex-1 flex-col gap-1 overflow-x-hidden overflow-y-auto px-0.5 py-1">
        {items.map((item) => {
          const active = isActive(item.href);
          const linkEl = (
            <Link
              href={item.href}
              prefetch={false}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-[10px] py-[9px] no-underline transition duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover",
                showExpanded ? "justify-start px-3.5" : "justify-center px-0",
                active
                  ? "bg-[#d97706]/[0.12] hover:bg-[#d97706]/[0.18]"
                  : "bg-transparent hover:bg-white/[0.04]"
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex min-w-[24px] items-center justify-center [&_svg]:h-5 [&_svg]:w-5",
                  active ? "text-[#d97706]" : "text-[#a1a1aa]"
                )}
              >
                {item.icon}
              </span>
              <span
                className={
                  showExpanded
                    ? cn(
                        "truncate text-sm",
                        active
                          ? "font-semibold text-[#f4f4f5]"
                          : "font-medium text-[#d4d4d4]"
                      )
                    : "sr-only"
                }
              >
                {item.text}
              </span>
            </Link>
          );

          return !isMobile && isCollapsed ? (
            <Tooltip key={item.href} title={item.text} className="w-full block">
              <div className="w-full">{linkEl}</div>
            </Tooltip>
          ) : (
            <div key={item.href}>{linkEl}</div>
          );
        })}
      </nav>

      {/* Bottom Items */}
      {bottomItems.length > 0 && (
        <div
          className={cn(
            "mt-auto flex flex-col gap-1 border-t border-white/[0.08] pt-2 pb-2",
            showExpanded ? "px-3" : "px-2"
          )}
        >
          {bottomItems.map((item) => {
            const linkEl = (
              <Link
                href={item.href}
                prefetch={false}
                className={cn(
                  "flex items-center gap-3 rounded-[10px] py-2 text-[#d97706] no-underline transition duration-150 hover:bg-[#d97706]/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover",
                  showExpanded ? "justify-start px-3.5" : "justify-center px-0"
                )}
              >
                <span
                  aria-hidden="true"
                  className="flex min-w-[24px] items-center justify-center [&_svg]:h-5 [&_svg]:w-5"
                >
                  {item.icon}
                </span>
                <span
                  className={
                    showExpanded
                      ? "text-sm font-semibold whitespace-nowrap"
                      : "sr-only"
                  }
                >
                  {item.text}
                </span>
              </Link>
            );

            return !isMobile && isCollapsed ? (
              <Tooltip
                key={item.href}
                title={item.text}
                className="w-full block"
              >
                <div className="w-full">{linkEl}</div>
              </Tooltip>
            ) : (
              <div key={item.href}>{linkEl}</div>
            );
          })}
        </div>
      )}

      <Divider />

      {/* User Section & Sign Out */}
      <div className={cn(showExpanded ? "p-3" : "p-2")}>
        <div
          className={cn(
            "mb-2.5 flex min-h-[40px] items-center gap-3",
            showExpanded ? "justify-start px-1" : "justify-center px-0"
          )}
        >
          {session?.user && (
            <>
              <Avatar
                src={session.user.image || undefined}
                alt={session.user.name || "User"}
                size={34}
                className="bg-[#d97706] font-bold text-[#141416]"
              >
                {session.user.name?.[0]?.toUpperCase()}
              </Avatar>
              {showExpanded && (
                <div className="min-w-0 flex-1 overflow-hidden">
                  <span className="block truncate text-[0.85rem] font-semibold text-[#f4f4f5]">
                    {session.user.name}
                  </span>
                  <p className="truncate text-xs text-[#a1a1aa]">
                    {session.user.email}
                  </p>
                  {banned && (
                    <span className="mt-1 inline-block rounded-md border border-red-500/25 bg-red-500/12 px-2 py-0.5 text-xs font-semibold text-[#ef4444]">
                      ระงับการใช้งาน
                    </span>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* Sign Out Button */}
        {!isMobile && isCollapsed ? (
          <Tooltip title="ออกจากระบบ" className="block w-full">
            <button
              type="button"
              onClick={handleSignOut}
              aria-label="ออกจากระบบ"
              className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-[10px] bg-red-500/[0.08] text-[#f87171] transition hover:bg-red-500/15"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
            </button>
          </Tooltip>
        ) : (
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full cursor-pointer items-center gap-3 rounded-[10px] bg-red-500/[0.08] px-3 py-[9px] text-sm font-semibold text-[#f87171] transition hover:bg-red-500/15"
          >
            <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>ออกจากระบบ</span>
          </button>
        )}
      </div>
    </aside>
  );

  // Mobile: Top bar + Drawer via Portal
  if (isMobile) {
    return (
      <>
        <header className="fixed inset-x-0 top-0 z-[1200] flex h-14 items-center border-b border-white/[0.08] bg-[#141414]/95 px-4 backdrop-blur-[18px]">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="เปิดเมนู"
            className="mr-3 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#fafafa] transition hover:bg-white/[0.08]"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <span className="text-base font-bold text-[#f4f4f5]">{title}</span>
        </header>

        {mobileOpen && (
          <Portal>
            <div
              role="presentation"
              className="fixed inset-0 z-[1300] flex bg-black/65 backdrop-blur-xs animate-fade-in"
              onMouseDown={(event) => {
                if (event.target === event.currentTarget) setMobileOpen(false);
              }}
            >
              <div
                ref={(el) => {
                  drawerRef.current = el;
                  if (el && pendingDrawerFocus.current) {
                    pendingDrawerFocus.current = false;
                    queueMicrotask(() => {
                      const focusables = Array.from(
                        el.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
                      );
                      (focusables[0] ?? el).focus({ preventScroll: true });
                    });
                  }
                }}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={title}
                className="h-full w-[272px] border-r border-white/[0.08] bg-[#141414] shadow-2xl focus:outline-none"
              >
                {sidebarContent}
              </div>
            </div>
          </Portal>
        )}
      </>
    );
  }

  // Desktop: sticky sidebar
  return (
    <div className="sticky top-0 z-[100] h-screen shrink-0 p-3">
      {sidebarContent}
    </div>
  );
}
