import { describe, expect, it, mock } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { parse } from "node-html-parser";
import { isAdminRole, isUserBanned, type SessionLike } from "@/lib/auth-client";
import { Avatar } from "@/app/components/ui/primitives/Avatar";

const navState = {
  pathname: "/dashboard/admin/users",
  session: null as SessionLike,
  pending: true,
};

mock.module("next/navigation", () => ({
  usePathname: () => navState.pathname,
  useRouter: () => ({ push() {}, refresh() {} }),
}));
mock.module("@/lib/auth-client", () => ({
  useSession: () => ({ data: navState.session, isPending: navState.pending }),
  isAdminRole,
  isUserBanned,
  signOutAndSync: async () => {},
}));
mock.module("@/app/contexts/ToastContext", () => ({
  useToast: () => ({ showError() {}, showSuccess() {} }),
}));

const { default: CollapsibleSidebar } = await import(
  "@/app/components/layout/CollapsibleSidebar"
);
const { default: UnifiedDashboardSidebar } = await import(
  "@/app/components/layout/UnifiedDashboardSidebar"
);

describe("dashboard layout stability", () => {
  it("renders a pre-paint sidebar slot class so collapsed sidebars reserve 88px before hydration", () => {
    const root = parse(
      renderToStaticMarkup(
        createElement(CollapsibleSidebar, {
          title: "MAGGA Admin",
          items: [],
          storageKey: "unified-dashboard-sidebar-collapsed",
        })
      )
    );
    const slot = root.querySelector(".magga-dashboard-sidebar-slot");
    expect(slot).not.toBeNull();
    expect(slot?.getAttribute("class")).toContain("w-[296px]");
  });

  it("renders explicit width and height attributes on Avatar images", () => {
    const root = parse(
      renderToStaticMarkup(
        createElement(Avatar, {
          src: "https://example.com/avatar.webp",
          alt: "Admin",
          size: 36,
        })
      )
    );
    const img = root.querySelector("img");
    expect(img?.getAttribute("width")).toBe("36");
    expect(img?.getAttribute("height")).toBe("36");
  });

  it("keeps UnifiedDashboardSidebar SSR placeholder stable on admin routes while session is pending", () => {
    navState.pathname = "/dashboard/admin/manga";
    navState.session = null;
    navState.pending = true;
    const root = parse(
      renderToStaticMarkup(createElement(UnifiedDashboardSidebar))
    );
    expect(root.querySelector(".magga-dashboard-sidebar-slot")).not.toBeNull();
  });
});
