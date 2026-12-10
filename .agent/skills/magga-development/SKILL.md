---
name: magga-development
description: Comprehensive development guidelines for Magga - a Next.js manga management system with PostgreSQL, Drizzle ORM, Better Auth, Tailwind CSS v4, custom UI primitives, and Liquid Glass UI. Features include user profiles, blocking system, comment moderation, view history analytics, and avatar/manga uploads. Use when making changes to the codebase, adding features, fixing bugs, or optimizing performance.
---

# Magga Development Skill

> **Note:** Additional rules are defined in `AGENTS.md` at the project root. Always read `AGENTS.md` before making changes.

This skill provides guidelines for developing features in the Magga manga management system.

## Project Overview

**Magga** is a modern manga management web application built with:

| Stack | Version |
|-------|---------|
| **Framework** | Next.js 16.5.1 (App Router) |
| **React** | React 19.3.1 |
| **Runtime & Package Manager** | Bun 1.4.4 (`.bun-version`) |
| **Database** | PostgreSQL via `pg` + `postgres` drivers |
| **ORM** | Drizzle ORM 0.45.4 |
| **Authentication** | Better Auth 1.7.30 (Credentials + Google OAuth) |
| **UI & Styling** | Tailwind CSS v4 + custom primitives (`app/components/ui/primitives/`) + Liquid Glass (`components/liquid-glass/` via `@ui-sdk/react`) + Lucide React |
| **Language** | TypeScript 6.0.3 |
| **Storage** | Cloudflare R2 (images & avatars via `@aws-sdk/client-s3`) |
| **Deployment** | Vercel Hobby Plan |

> ⚠️ **Vercel Hobby Limits**: Max 60s execution per Serverless Function. No background jobs. Free plan = 1 project. Keep Edge Functions lightweight.

## When to Use This Skill

Use this skill when:
- Adding new features to Magga
- Fixing bugs or issues
- Optimizing performance
- Working with the database schema
- Implementing UI components or admin dashboard views
- Setting up authentication flows
- Deploying to Vercel
- Curating manga or author metadata via MCP: use the `magga-metadata-curation` skill

## Version Updates

Before finishing any codebase change, update the project version in `package.json` and `bun.lock`.

- Use `bun run version patch` for bug fixes, dependency updates, small UI/copy/docs/workflow changes, and low-risk maintenance.
- Use `bun run version minor` for compatible user-facing features, new routes, new settings, or new API capabilities.
- Use `bun run version major` for breaking changes or required manual migrations.
- If a task edits files but should not bump the version, document the reason in the final response.

## Architecture Decision Trees

### 1. Adding a New Feature

```
Is it a new page?
├─ YES → Create in `app/` directory following App Router conventions
│         ├─ Admin pages live under `app/dashboard/admin/`
│         ├─ Use Server Components by default
│         ├─ Add 'use client' only when needed (forms, interactivity)
│         └─ Create loading.tsx and error.tsx for better UX
│
└─ NO → Is it a component?
         ├─ YES → Is it a primitive, dashboard, or feature component?
         │        ├─ UI primitive → Add to `app/components/ui/primitives/`
         │        ├─ Dashboard shared → Add to `app/components/dashboard/`
         │        └─ Feature-specific → Add to `app/components/features/`
         │
         └─ NO → Is it an API endpoint?
                  └─ YES → Create in `app/api/` directory
                           ├─ Validate input with Zod
                           ├─ Check authentication/authorization
                           └─ Use proper HTTP status codes
```

### 2. Database Schema Changes

```
Need to modify database?
├─ Update `db/schema.ts` (or domain schema file imported by `db/schema.ts`)
├─ Run `bun run db:generate` then `bun run db:migrate`
├─ Update TypeScript types if needed
└─ Update affected API endpoints and components
```

### 3. Adding API Routes

```
Creating new API endpoint?
├─ Create route.ts in `app/api/<endpoint>/`
├─ Implement proper HTTP methods (GET, POST, PUT, DELETE)
├─ Add authentication check using Better Auth session / `authenticateRequest`
├─ Validate request body/params with Zod
├─ Handle errors gracefully
└─ Return appropriate status codes and data
```

## Code Review Checklist

### ✅ General Best Practices

- [ ] Code follows TypeScript best practices
- [ ] No unused imports or variables
- [ ] Proper error handling with try-catch blocks
- [ ] Console.logs removed (except for structured server diagnostics)
- [ ] Accessibility considerations (ARIA labels, keyboard navigation, semantic HTML)
- [ ] Unit/integration tests written with `bun:test` under `__tests__/`

### ✅ Next.js 16+ Specific

- [ ] Server Components used by default
- [ ] Client Components marked with `'use client'`
- [ ] `params` and `searchParams` are **awaited** (async in Next.js 15+)
- [ ] `cookies()` and `headers()` are **awaited**
- [ ] Images use `next/image` with proper sizing
- [ ] Fonts loaded via `next/font`
- [ ] Metadata properly configured for SEO

### ✅ Database & Drizzle

- [ ] Drizzle queries include necessary relations (use `db.query` API)
- [ ] Indexes used for frequently queried fields
- [ ] Migrations have descriptive names
- [ ] No N+1 queries — use `.with()` for relations
- [ ] Use `db.transaction()` for multi-step writes

### ✅ Authentication & Security

- [ ] Routes protected with Better Auth session checks (`authenticateRequest` / `requireAdminPage`)
- [ ] Role-based access control (RBAC) implemented where needed
- [ ] Input sanitization for user-provided data
- [ ] CSRF protection enabled (`authFetch` on client mutations/admin reads)
- [ ] Sensitive data not exposed in client components

### ✅ UI/UX (Tailwind CSS v4 + Custom Primitives + Liquid Glass)

- [ ] Responsive design (mobile, tablet, desktop) with zero horizontal overflow
- [ ] Loading states with skeletons (`Skeleton`) or non-blocking refresh indicators
- [ ] Prevent CLS: fixed/reserved dimensions on dynamic containers, wrap floating overlays in `<Portal>`
- [ ] Use shared primitives from `@/app/components/ui/primitives` (`Modal`, `Alert`, `Spinner`, `Chip`, `MaggaGlassButton`, `Portal`, `Tooltip`, etc.) and dashboard helpers from `@/app/components/dashboard/system`
- [ ] Keep `components/liquid-glass/` (`GlassTabs`, `GlassButton`, `GlassActionButton`, `GlassLens`) unmodified verbatim; customize only via props, `className`, `highlightClassName`, or wrappers in `app/components/ui/primitives/`
- [ ] Consistent styling with `maggaColors`, `maggaRadii`, `maggaShadows` from `@/lib/design-tokens`
- [ ] **Strict No Purple Policy**: No `#8b5cf6`, `#7c3aed`, `#a78bfa`, or purple/violet tints; use Archive Gold (`#d97706` / `#f59e0b`)
- [ ] Manga cards use 3:4 aspect ratio, frosted glass category badge, 1-line title, and 1-line author
- [ ] Refer to `DESIGN_SYSTEM.md` for full component specifications
- [ ] Form validation with helpful error messages

### ✅ Performance

- [ ] Static pages use ISR when appropriate
- [ ] Dynamic imports for heavy components
- [ ] Images optimized (`next/image` with proper sizes)
- [ ] Database queries optimized (no N+1 queries)
- [ ] API routes stay under 60s (Vercel Hobby limit)

## Common Patterns

### Server Component with Database Query

```typescript
import { db } from "@/db";
import { manga as mangaTable } from "@/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";

export default async function MangaPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params; // Must await in Next.js 15+

  const manga = await db.query.manga.findFirst({
    where: eq(mangaTable.id, id),
    with: {
      category: true,
      mangaTags_mangaId: {
        with: { tag_tagId: true }
      }
    },
  });

  if (!manga) notFound();

  return <MangaDetail manga={manga} />;
}
```

### Protected API Route

```typescript
import { authenticateRequest } from "@/lib/auth-helpers";
import { NextResponse } from "next/server";
import { db } from "@/db";
import { manga as mangaTable } from "@/db/schema";

export async function POST(request: Request) {
  const auth = await authenticateRequest(request, { role: "admin" });
  if (!auth.ok) return auth.response;

  try {
    const body = await request.json();
    const [result] = await db.insert(mangaTable).values(body).returning();
    return NextResponse.json(result);
  } catch (error) {
    console.error("Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
```

### Form Component with React 19 & Magga Primitives

```typescript
"use client";

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { dashboardTextFieldClass } from "@/app/components/dashboard/system";
import { MaggaGlassButton } from "@/app/components/ui/primitives";
import { authFetch } from "@/lib/auth-fetch";

export default function MangaForm() {
  const router = useRouter();
  const [state, action, pending] = useActionState(
    async (_prevState: { error?: string; success?: boolean } | null, formData: FormData) => {
      const response = await authFetch("/api/manga", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(formData)),
      });
      if (!response.ok) return { error: "Failed to create manga" };
      router.push("/dashboard/admin/manga");
      router.refresh();
      return { success: true };
    },
    null
  );

  return (
    <form action={action} className="space-y-4">
      <input name="title" className={dashboardTextFieldClass} required />
      {state?.error && <p className="text-sm text-[#f87171]">{state.error}</p>}
      <MaggaGlassButton type="submit" tone="gold" disabled={pending}>
        {pending ? "กำลังบันทึก..." : "บันทึก"}
      </MaggaGlassButton>
    </form>
  );
}
```

## File Organization

```
magga/
├── AGENTS.md                   # Project rules (read this first!)
├── DESIGN_SYSTEM.md            # Visual & component standards
├── __tests__/                  # bun:test unit & integration tests
├── app/
│   ├── (home)/                 # Public catalog & landing pages
│   ├── [mangaId]/              # Public manga detail & reader
│   ├── api/                    # API routes (admin, auth, manga, user, mcp)
│   ├── auth/                   # Authentication pages
│   ├── components/             # React components
│   │   ├── common/             # Shared cross-cutting components
│   │   ├── dashboard/          # Admin dashboard system, charts, controls
│   │   ├── features/           # Feature-specific components
│   │   ├── forms/              # Form components
│   │   ├── layout/             # Header, footer, shell
│   │   ├── modals/             # Feature modals
│   │   └── ui/primitives/      # Reusable Tailwind v4 UI primitives
│   ├── dashboard/admin/        # Admin workspace (overview, manga, metadata, comments, users, etc.)
│   ├── profile/                # User profile pages
│   └── settings/               # Account settings
├── components/liquid-glass/    # Verbatim Liquid Glass controls (GlassTabs, GlassButton, etc.)
├── db/                         # Drizzle instance + PostgreSQL schemas & migrations
│   ├── index.ts                # Singleton db connection
│   └── schema.ts               # Core schema entrypoint
├── lib/                        # Utilities, auth, design tokens, view history, rate-limit
├── public/                     # Static assets
└── types/                      # TypeScript type definitions
```

## Helpful Commands

```bash
# Development
bun install --frozen-lockfile   # Install pinned dependencies
bun run dev                     # Start dev server

# Validation
bun run typecheck               # Run TypeScript check
bun run lint                    # Run ESLint
bun run test                    # Run bun:test suite with file isolation

# Database (PostgreSQL + Drizzle)
bun run db:generate             # Generate migration files
bun run db:migrate              # Apply migrations to DB
bun run db:push                 # Push schema (dev/prototyping only)
bun run db:studio               # Open Drizzle Studio UI

# Release & Build
bun run version patch|minor|major  # Sync version in package.json and bun.lock
bun run build                   # Production build (includes auth:check)
bun run start                   # Start production server
```

## Common Issues & Solutions

### Issue: Hydration Mismatch
**Solution**: Ensure server and client render the same content. Wrap client-only floating overlays in `<Portal>` and guard browser-only APIs (`window`, `ResizeObserver`) inside `useEffect`.

### Issue: `params` / `cookies()` / `headers()` not awaited
**Solution**: All these APIs are async in Next.js 15+. Always `await` them.
```typescript
const { id } = await params;
const cookieStore = await cookies();
const headersList = await headers();
```

### Issue: Session Not Persisting
**Solution**: Verify Better Auth config in `lib/auth.ts`, check `BETTER_AUTH_SECRET` and `BETTER_AUTH_URL` env vars, ensure cookies are set correctly.

### Issue: Build Errors on Vercel
**Solution**: Run `bun run typecheck`, `bun run lint`, and `bun run build` locally first. Check TypeScript errors and verify all env vars in the Vercel dashboard.

### Issue: API Route Timeout on Vercel Hobby
**Solution**: Hobby plan has 60s max execution. Avoid long-running operations. Move heavy tasks to async patterns or reduce data processing.

### Issue: Database Connection Pool Exhausted
**Solution**: Ensure Drizzle client is a singleton in `db/index.ts`. Avoid creating new connections per request.

## Resources

- [Next.js Docs](https://nextjs.org/docs)
- [Drizzle ORM Docs](https://orm.drizzle.team/docs/overview)
- [Tailwind CSS v4 Docs](https://tailwindcss.com/docs)
- [Better Auth Docs](https://better-auth.com/docs)
- [Vercel Hobby Plan Limits](https://vercel.com/docs/limits/overview)
