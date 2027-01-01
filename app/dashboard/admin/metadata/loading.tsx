"use client";

import { useSearchParams } from "next/navigation";
import AdminListControls from "@/app/components/dashboard/AdminListControls";
import MetadataHeader from "@/app/components/dashboard/MetadataHeader";
import { adminPageQuery } from "@/lib/admin-pagination";
import MetadataManager from "./MetadataManager";

export default function MetadataLoading() {
  const params = useSearchParams();
  const query = adminPageQuery(Object.fromEntries(params));

  const isTags = params.get("tab") === "tags";

  return (
    <div className="mx-auto max-w-[1600px] px-0 py-2 md:px-1 md:py-1">
      <MetadataHeader />
      <AdminListControls loading query={query} hasMore={false} count={0} />
      <MetadataManager
        loading
        loadingCount={isTags ? query.limit : 6}
        initialTab={isTags ? 1 : 0}
        initialCategories={[]}
        initialTags={[]}
      />
    </div>
  );
}
