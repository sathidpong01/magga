"use client";

import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  FolderKanban,
  Home,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MessageSquare,
  PlusSquare,
  UserPen,
  Users,
} from "lucide-react";
import CollapsibleSidebar, {
  SidebarItem,
} from "@/app/components/layout/CollapsibleSidebar";
import { isAdminRole, isUserBanned, useSession } from "@/lib/auth-client";

export default function UnifiedDashboardSidebar() {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const isAdmin =
    isAdminRole(session) ||
    (isPending && pathname.startsWith("/dashboard/admin"));
  const banned = isUserBanned(session);

  // Menu items based on role
  const menuItems: SidebarItem[] = [
    // Regular user items (hidden if admin)
    ...(!isAdmin
      ? [
          ...(banned
            ? []
            : [
                {
                  text: "ฝากลงมังงะ",
                  href: "/dashboard/submit",
                  icon: <PlusSquare className="h-5 w-5" />,
                },
              ]),
          {
            text: "รายการของฉัน",
            href: "/dashboard/submissions",
            icon: <ClipboardList className="h-5 w-5" />,
          },
        ]
      : []),

    // Admin-only items
    ...(isAdmin
      ? [
          {
            text: "ภาพรวม",
            href: "/dashboard/admin",
            icon: <LayoutDashboard className="h-5 w-5" />,
          },
          {
            text: "จัดการมังงะ",
            href: "/dashboard/admin/manga",
            icon: <BookOpen className="h-5 w-5" />,
          },
          {
            text: "ข้อเสนอ MCP",
            href: "/dashboard/admin/mcp-drafts",
            icon: <ClipboardList className="h-5 w-5" />,
          },
          {
            text: "การฝากลง",
            href: "/dashboard/admin/submissions",
            icon: <Inbox className="h-5 w-5" />,
          },
          {
            text: "คอมเมนต์",
            href: "/dashboard/admin/comments",
            icon: <MessageSquare className="h-5 w-5" />,
          },
          {
            text: "โฆษณา",
            href: "/dashboard/admin/advertisements",
            icon: <Megaphone className="h-5 w-5" />,
          },
          {
            text: "หมวดหมู่",
            href: "/dashboard/admin/metadata",
            icon: <FolderKanban className="h-5 w-5" />,
          },
          {
            text: "ผู้แต่ง",
            href: "/dashboard/admin/authors",
            icon: <UserPen className="h-5 w-5" />,
          },
          {
            text: "ผู้ใช้",
            href: "/dashboard/admin/users",
            icon: <Users className="h-5 w-5" />,
          },
        ]
      : []),
  ];

  const bottomItems: SidebarItem[] = [
    {
      text: "กลับหน้าแรก",
      href: "/",
      icon: <Home className="h-5 w-5" />,
    },
  ];

  const title = isAdmin ? "MAGGA Admin" : "MAGGA Workspace";

  return (
    <CollapsibleSidebar
      title={title}
      items={menuItems}
      bottomItems={bottomItems}
      storageKey="unified-dashboard-sidebar-collapsed"
      session={session ?? null}
      banned={banned}
    />
  );
}
