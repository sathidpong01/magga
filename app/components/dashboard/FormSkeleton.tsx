import { submissionDailyLimit, submissionPageLimit } from "@/lib/submission-input";
import { Skeleton } from "@/app/components/ui/primitives";
import {
  DashboardPageHeader,
  DashboardSectionTitle,
  DashboardSurface,
} from "./system";

export function FormSkeleton({
  mode = "admin",
  editing = false,
}: {
  mode?: "admin" | "submission";
  editing?: boolean;
}) {
  const field = (height = 56) => (
    <Skeleton
      variant="rounded"
      width="100%"
      height={height}
      className="rounded-lg"
    />
  );

  const title = editing
    ? mode === "admin"
      ? "แก้ไขมังงะ"
      : "แก้ไขรายการฝากลง"
    : mode === "admin"
      ? "สร้างมังงะใหม่"
      : "ฝากลงมังงะ";

  return (
    <div data-skeleton="manga-form" aria-busy="true">
      <p className="mb-2 text-sm text-[#a1a1aa]">ข้อมูลพร้อมแก้ไข</p>
      <DashboardPageHeader
        eyebrow={mode === "admin" ? "CONTENT MANAGER" : "SUBMISSION"}
        title={title}
        description={
          mode === "admin"
            ? "จัดการข้อมูลหลัก ปก เนื้อหา เมทาดาทา และลำดับหน้าของเรื่องให้พร้อมเผยแพร่"
            : "กรอกข้อมูลเรื่อง ปก หน้าอ่าน และรายละเอียดที่จำเป็นเพื่อส่งให้ทีมตรวจสอบ"
        }
      >
        <div className="flex flex-wrap gap-2">
          {[
            80,
            ...(!editing && mode === "admin" ? [160] : []),
            ...(mode === "admin" ? [152] : []),
            136,
          ].map((width, i) => (
            <Skeleton key={i} variant="rounded" width={width} height={44} />
          ))}
        </div>
      </DashboardPageHeader>
      {mode === "submission" && (
        <p className="mb-2 min-h-6 text-sm text-magga-text-secondary">
          สูงสุด {submissionPageLimit} หน้า ไม่รวมปก
          {!editing && (" · วันนี้เหลือ …/" + submissionDailyLimit + " เรื่อง · เริ่มนับใหม่เที่ยงคืนตามเวลาไทย")}
        </p>
      )}
      <div className="mb-6 min-h-[28px]" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="order-1 lg:order-2 lg:col-span-4">
          <DashboardSurface className="min-h-[600px]">
            <DashboardSectionTitle
              title="ข้อมูลเรื่อง"
              description="กรอกชื่อเรื่องและรายละเอียดประกอบภาพก่อนบันทึก"
            />
            <div className="flex flex-col gap-5">
              {field()}
              <div>
                {field()}
                <p className="mt-1 text-xs text-[#71717a]">
                  ตัวอย่างลิงก์: /your-slug
                </p>
              </div>
              {field(145)}
              {field()}
              {mode === "admin" && <div>
                {field()}
                <p className="mt-1 text-xs text-[#71717a]">
                  สำหรับแสดงใน og:title เมื่อแชร์ลิงก์ (auto-filled from author)
                </p>
              </div>}
              {field()}
              {field()}
            </div>
          </DashboardSurface>
        </div>
        <div className="order-2 lg:order-1 lg:col-span-8">
          <DashboardSurface className="h-full min-h-[600px]">
            <div className="mb-2 flex min-h-[44px] items-center justify-between">
              <h2 className="text-base font-bold text-[#f4f4f5]">
                จัดลำดับหน้า
              </h2>
              <Skeleton variant="rounded" width={96} height={44} />
            </div>
            <div className="flex flex-col gap-4">
              {field(220)}
              {field(44)}
            </div>
          </DashboardSurface>
        </div>
      </div>
      <div className="mt-6 min-h-[64px]">{field(64)}</div>
    </div>
  );
}
