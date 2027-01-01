import { describe, expect, it, mock } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parse } from "node-html-parser";
import { isAdminRole, isUserBanned, type SessionLike } from "@/lib/auth-client";

const state = { pathname: "/", session: null as SessionLike, pending: false };
mock.module("next/navigation", () => ({
  usePathname: () => state.pathname,
  useRouter: () => ({ refresh() {} }),
}));
mock.module("@/lib/auth-client", () => ({
  useSession: () => ({ data: state.session, isPending: state.pending }),
  isAdminRole,
  isUserBanned,
  signOutAndSync: async () => {},
}));
mock.module("@/app/contexts/ToastContext", () => ({
  useToast: () => ({ showError() {}, showSuccess() {} }),
}));
mock.module("next/dynamic", () => ({ default: () => () => null }));
const { default: Header } = await import("@/app/components/layout/Header");

function renderSubmit(pathname: string, session: SessionLike = null, pending = false) {
  Object.assign(state, { pathname: new URL(pathname, "https://magga.test").pathname, session, pending });
  const root = parse(renderToStaticMarkup(createElement(Header)));
  const button = root.querySelectorAll("a").find((link) => link.getAttribute("href")?.includes("submit"))!;
  const classes = button.classNames.split(/\s+/).filter(Boolean);
  return { button, classes };
}

describe("header submission navigation", () => {
  it.each(["/", "/?author=Beep", "/?category=MM", "/?tags=Furry", "/tag/Furry", "/tag/Group", "/category/MM"])(
    "shows a direct submit action for guests and members on %s at mobile and tablet widths",
    (pathname) => {
      for (const session of [null, { user: { id: "reader", role: "user", name: "Reader" } }]) {
        const { button, classes } = renderSubmit(pathname, session);
        expect(classes).toContain("inline-flex");
        expect(classes).not.toContain("hidden");
        expect(button.parentNode?.getAttribute("data-header-toolbar")).toBe("true");
        expect(button.getAttribute("href")).toBe(
          session ? "/dashboard/submit" : "/auth/signin?callbackUrl=%2Fdashboard%2Fsubmit"
        );
      }
    }
  );

  it.each(["/passing-love-1", "/profile/reader", "/settings", "/changelog", "/dashboard/submit"])(
    "hides the compact action outside catalog pages: %s",
    (pathname) => {
      const { classes } = renderSubmit(pathname, { user: { id: "reader", role: "user" } });
      expect(classes).toContain("hidden");
      expect(classes).toContain("lg:inline-flex");
    }
  );

  it("reserves the catalog action during session loading and preserves the admin exclusion", () => {
    const loadingClasses = renderSubmit("/", null, true).classes;
    expect(loadingClasses).toContain("inline-flex");
    expect(loadingClasses).not.toContain("hidden");
    const adminClasses = renderSubmit("/", { user: { id: "admin", role: "admin" } }).classes;
    expect(adminClasses).toContain("invisible");
  });

  it("keeps desktop navigation container dimensions invariant across loading, guest, member, and admin states", () => {
    const states: Array<[SessionLike, boolean]> = [
      [null, true],
      [null, false],
      [{ user: { id: "reader", role: "user", name: "Reader" } }, false],
      [{ user: { id: "admin", role: "admin", name: "Admin" } }, false],
    ];
    const slotClasses = states.map(([session, pending]) => {
      Object.assign(state, { pathname: "/", session, pending });
      const root = parse(renderToStaticMarkup(createElement(Header)));
      const toolbar = root.querySelector('[data-header-toolbar="true"]')!;
      const desktopNav = toolbar.childNodes
        .filter((node) => "tagName" in node && node.tagName === "DIV")
        .at(1);
      expect(desktopNav).toBeDefined();
      return (desktopNav as unknown as { classNames: string }).classNames
        .split(/\s+/)
        .filter(Boolean)
        .sort()
        .join(" ");
    });

    expect(new Set(slotClasses).size).toBe(1);
    expect(slotClasses[0]).toContain("w-[112px]");
    expect(slotClasses[0]).toContain("h-10");
    expect(slotClasses[0]).not.toContain("min-w-[180px]");
  });
});
