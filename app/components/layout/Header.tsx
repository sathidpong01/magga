"use client";

import { useState, useEffect, useId, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import dynamic from "next/dynamic";
import {
  CloudUpload,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu as MenuIcon,
  Settings,
  User,
} from "lucide-react";
import { useSession, signOutAndSync, isAdminRole, isUserBanned } from "@/lib/auth-client";
import { useToast } from "@/app/contexts/ToastContext";
import { Avatar, Chip, Divider, MaggaGlassButton } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

const AuthModal = dynamic(() => import("@/app/components/features/auth/AuthModal"), { ssr: false });

export default function Header() {
  const { data: session, isPending } = useSession();
  const { showError, showSuccess } = useToast();
  const pathname = usePathname();
  const router = useRouter();
  const [isScrolled, setIsScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [isDesktopLg, setIsDesktopLg] = useState(false);
  const menuId = useId();
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktopLg(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        triggerRef.current &&
        !triggerRef.current.contains(target)
      ) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        triggerRef.current?.focus({ preventScroll: true });
        return;
      }
      if (
        menuRef.current &&
        ["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)
      ) {
        const items = Array.from(
          menuRef.current.querySelectorAll<HTMLElement>('[role="menuitem"]')
        );
        if (items.length === 0) return;
        event.preventDefault();
        const currentIndex = items.indexOf(document.activeElement as HTMLElement);
        if (event.key === "Home") {
          items[0].focus();
        } else if (event.key === "End") {
          items[items.length - 1].focus();
        } else if (event.key === "ArrowDown") {
          items[currentIndex < items.length - 1 ? currentIndex + 1 : 0].focus();
        } else if (event.key === "ArrowUp") {
          items[currentIndex > 0 ? currentIndex - 1 : items.length - 1].focus();
        }
      }
    };
    document.addEventListener("mousedown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleMenuToggle = (event: React.MouseEvent<HTMLButtonElement>) => {
    triggerRef.current = event.currentTarget;
    setMenuOpen((prev) => !prev);
  };

  const handleMenuClose = () => {
    setMenuOpen(false);
    requestAnimationFrame(() => {
      const trigger = triggerRef.current;
      if (trigger?.isConnected && document.activeElement === document.body) {
        trigger.focus({ preventScroll: true });
      }
    });
  };

  const isAdmin = isAdminRole(session);
  const banned = isUserBanned(session);
  const isCatalogPage =
    pathname === "/" || pathname.startsWith("/tag/") || pathname.startsWith("/category/");
  const submitHref = session
    ? "/dashboard/submit"
    : "/auth/signin?callbackUrl=%2Fdashboard%2Fsubmit";

  return (
    <>
      <header
        className={cn(
          "sticky top-0 z-[1100] w-full border-b transition-colors duration-200",
          isScrolled
            ? "border-white/[0.07] bg-[#141416]/90 backdrop-blur-md"
            : "border-transparent bg-transparent"
        )}
      >
        {banned && (
          <div className="w-full bg-red-500 px-3 py-1 text-center text-sm font-semibold text-white">
            บัญชีของคุณถูกระงับ: คุณสามารถดูเนื้อหาได้แต่ไม่สามารถแสดงความคิดเห็นหรือโพสต์ได้
          </div>
        )}

        <div className="mx-auto max-w-[1280px] px-4 sm:px-6">
          <div
            data-header-toolbar="true"
            className="relative flex h-[56px] items-center sm:h-[60px]"
          >
            <Link
              href="/"
              prefetch={false}
              className="mr-2 flex items-center no-underline"
            >
              <Image
                src="/logo.svg"
                alt="Magga Logo"
                width={100}
                height={32}
                priority
                className="h-auto max-h-[32px] w-auto cursor-pointer transition-transform duration-200 hover:-translate-x-0.5 hover:-translate-y-0.5 active:translate-x-[1.5px] active:translate-y-[1.5px] active:scale-[0.98]"
                onError={(e) => {
                  const target = e.currentTarget;
                  target.style.display = "none";
                  const parent = target.parentElement;
                  if (parent) {
                    parent.innerHTML =
                      '<span style="color:#fbbf24;font-weight:700;font-size:1.5rem;letter-spacing:-1px;">MAGGA</span>';
                  }
                }}
              />
            </Link>

            <div className="flex-1" />

            <MaggaGlassButton
              asChild
              tone="gold"
              size="md"
              icon={<CloudUpload className="h-4 w-4" />}
              iconPosition="start"
              className={cn(
                "mr-1.5 min-h-[44px] shrink-0 rounded-lg px-3 text-[0.8rem] font-semibold sm:px-4 sm:text-[0.85rem] md:mr-3 lg:min-h-[40px]",
                isCatalogPage ? "inline-flex" : "hidden max-lg:!hidden lg:inline-flex",
                pathname === "/dashboard/submit" && "ring-2 ring-white/40",
                isAdmin ? "invisible absolute pointer-events-none" : "relative visible"
              )}
            >
              <Link href={submitHref} prefetch={false} data-header-submit="true">
                ฝากลงมังงะ
              </Link>
            </MaggaGlassButton>

            {/* Desktop Navigation */}
            <div
              className={cn(
                "hidden items-center justify-end gap-3 md:flex",
                isAdmin ? "min-w-[180px]" : "min-w-[88px]"
              )}
            >
              {isAdmin && (
                <MaggaGlassButton
                  asChild
                  tone="danger"
                  size="md"
                  icon={<LayoutDashboard className="h-4 w-4" />}
                  iconPosition="start"
                  className={cn(
                    "rounded-lg px-4 text-[0.85rem]",
                    pathname?.startsWith("/dashboard") && "ring-2 ring-white/40"
                  )}
                >
                  <Link href="/dashboard" prefetch={false}>
                    ผู้ดูแล
                  </Link>
                </MaggaGlassButton>
              )}

              <div className={cn("flex items-center justify-end", session ? "min-w-0" : "min-w-[88px]")}>
                {isPending ? (
                  <div className="h-10 w-[88px] animate-pulse rounded-lg bg-white/[0.06]" />
                ) : session ? (
                  <button
                    type="button"
                    id={`${menuId}-user-trigger`}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    aria-controls={menuOpen ? menuId : undefined}
                    onClick={handleMenuToggle}
                    aria-label="เปิดเมนูผู้ใช้"
                    className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-white/12 p-1 transition hover:border-magga-gold/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
                  >
                    <Avatar
                      src={session.user?.image}
                      alt={session.user?.name || "User"}
                      size={32}
                      shape="rounded"
                    >
                      {session.user?.name?.charAt(0)?.toUpperCase() || <User className="h-4 w-4" />}
                    </Avatar>
                  </button>
                ) : (
                  <MaggaGlassButton
                    tone="neutral"
                    size="md"
                    onClick={() => setAuthModalOpen(true)}
                    className="rounded-lg px-4 text-[0.85rem]"
                  >
                    เข้าสู่ระบบ
                  </MaggaGlassButton>
                )}
              </div>
            </div>

            {/* Mobile Menu Icon */}
            <div className="flex md:hidden">
              <button
                type="button"
                id={`${menuId}-mobile-trigger`}
                aria-haspopup="menu"
                aria-expanded={menuOpen}
                aria-controls={menuOpen ? menuId : undefined}
                onClick={handleMenuToggle}
                aria-label="เปิดเมนูนำทาง"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-magga-text transition hover:bg-white/[0.08] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
              >
                <MenuIcon className="h-6 w-6" />
              </button>
            </div>

            {/* Dropdown Menu */}
            {menuOpen && (
              <div
                ref={menuRef}
                id={menuId}
                role="menu"
                aria-labelledby={triggerRef.current?.id}
                className="absolute top-full right-0 z-[1200] mt-2 min-w-[224px] rounded-[12px] border border-white/[0.1] bg-magga-surface/95 p-1.5 text-magga-text shadow-magga-popover backdrop-blur-xl animate-fade-in"
              >
                {isPending ? (
                  <div className="flex items-center gap-3 px-3 py-3">
                    <div className="h-8 w-8 animate-pulse rounded-full bg-white/[0.08]" />
                    <div className="space-y-1.5">
                      <div className="h-3 w-20 animate-pulse rounded bg-white/[0.08]" />
                      <div className="h-2.5 w-12 animate-pulse rounded bg-white/[0.05]" />
                    </div>
                  </div>
                ) : session ? (
                  <>
                    <div role="presentation" className="px-3 py-2">
                      <div className="text-sm font-bold text-magga-text">
                        {session.user?.name}
                      </div>
                      <div className="mt-0.5 flex items-center gap-2">
                        <span className="text-xs text-magga-text-secondary">
                          {isAdmin ? "ผู้ดูแลระบบ" : "สมาชิก"}
                        </span>
                        {banned && (
                          <Chip label="ระงับการใช้งาน" tone="danger" size="sm" className="min-h-[20px] px-2 text-[0.7rem]" />
                        )}
                      </div>
                    </div>
                    <Divider className="my-1 border-white/10" />

                    {!isAdmin && !isDesktopLg && !isCatalogPage && (
                      <Link
                        role="menuitem"
                        href="/dashboard/submit"
                        prefetch={false}
                        onClick={handleMenuClose}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.85rem] text-magga-text no-underline transition hover:bg-white/[0.07] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                      >
                        <CloudUpload aria-hidden="true" className="h-4 w-4 text-magga-gold-hover" />
                        <span>ฝากลงมังงะ</span>
                      </Link>
                    )}

                    {!isAdmin && (
                      <Link
                        role="menuitem"
                        href="/dashboard/submissions"
                        prefetch={false}
                        onClick={handleMenuClose}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.85rem] text-magga-text no-underline transition hover:bg-white/[0.07] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                      >
                        <ListChecks aria-hidden="true" className="h-4 w-4 text-magga-text-secondary" />
                        <span>รายการของฉัน</span>
                      </Link>
                    )}

                    {isAdmin && (
                      <Link
                        role="menuitem"
                        href="/dashboard"
                        prefetch={false}
                        onClick={handleMenuClose}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.85rem] text-magga-text no-underline transition hover:bg-white/[0.07] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                      >
                        <LayoutDashboard aria-hidden="true" className="h-4 w-4 text-magga-gold-hover" />
                        <span>แดชบอร์ดผู้ดูแล</span>
                      </Link>
                    )}

                    <Link
                      role="menuitem"
                      href={`/profile/${(session?.user as { username?: string })?.username || session?.user?.id || ""}`}
                      prefetch={false}
                      onClick={handleMenuClose}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.85rem] text-magga-text no-underline transition hover:bg-white/[0.07] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                    >
                      <User aria-hidden="true" className="h-4 w-4 text-magga-text-secondary" />
                      <span>หน้าโปรไฟล์</span>
                    </Link>

                    <Link
                      role="menuitem"
                      href="/settings"
                      prefetch={false}
                      onClick={handleMenuClose}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.85rem] text-magga-text no-underline transition hover:bg-white/[0.07] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                    >
                      <Settings aria-hidden="true" className="h-4 w-4 text-magga-text-secondary" />
                      <span>ตั้งค่าบัญชี</span>
                    </Link>

                    <Divider className="my-1 border-white/10" />

                    <button
                      type="button"
                      role="menuitem"
                      onClick={async () => {
                        handleMenuClose();
                        try {
                          await signOutAndSync();
                          showSuccess("ออกจากระบบสำเร็จ");
                          router.refresh();
                        } catch (error) {
                          showError(
                            error instanceof Error
                              ? error.message
                              : "ออกจากระบบไม่สำเร็จ"
                          );
                        }
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[0.85rem] text-magga-danger-text transition hover:bg-red-500/10 focus-visible:bg-red-500/10 focus-visible:outline-none"
                    >
                      <LogOut aria-hidden="true" className="h-4 w-4" />
                      <span>ออกจากระบบ</span>
                    </button>
                  </>
                ) : (
                  <>
                    {!isDesktopLg && !isCatalogPage && (
                      <>
                        <Link
                          role="menuitem"
                          href="/auth/signin?callbackUrl=/dashboard/submit"
                          prefetch={false}
                          onClick={handleMenuClose}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-[0.85rem] text-magga-text no-underline transition hover:bg-white/[0.07] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                        >
                          <CloudUpload aria-hidden="true" className="h-4 w-4 text-magga-gold-hover" />
                          <span>ฝากลงมังงะ</span>
                        </Link>
                        <Divider className="my-1 border-white/10" />
                      </>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        handleMenuClose();
                        setAuthModalOpen(true);
                      }}
                      className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-[0.85rem] text-magga-text transition hover:bg-white/[0.07] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                    >
                      <User aria-hidden="true" className="h-4 w-4 text-magga-text-secondary" />
                      <span>เข้าสู่ระบบ</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onNavigate={() => setAuthModalOpen(false)}
      />
    </>
  );
}
