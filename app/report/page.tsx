import type { Metadata } from "next";
import { AlertTriangle, Mail } from "lucide-react";
import { Alert, Divider } from "@/app/components/ui/primitives";
import { createPageMetadata } from "@/lib/metadata";

export const metadata: Metadata = createPageMetadata({
  title: "รายงานการละเมิด - MAGGA",
  description: "แจ้งเรื่องการละเมิดลิขสิทธิ์และนโยบาย DMCA ของ MAGGA",
  path: "/report",
});

export default function ReportPage() {
  return (
    <div className="mx-auto w-full max-w-[900px] px-4 py-12 md:px-6">
      <article className="rounded-[14px] border border-white/[0.08] bg-[#1e1e22] p-6 shadow-[0_4px_20px_-2px_rgba(0,0,0,0.4)] md:p-10">
        <div className="mb-6 flex items-center gap-4">
          <AlertTriangle className="h-8 w-8 shrink-0 text-magga-gold" />
          <h1 className="text-3xl font-bold text-[#fafafa]">รายงานการละเมิด</h1>
        </div>

        <p className="mb-8 text-base leading-[1.8] text-[#d4d4d4]">
          หากต้องการแจ้งเรื่องการละเมิดลิขสิทธิ์กับเว็บไซต์ MAGGA คุณจะต้องส่งคำร้องเป็นลายลักษณ์อักษรผ่านช่องทางการติดต่อ
          โดยต้องมีข้อมูลตามที่ระบุไว้ในมาตรา 512(c)(3) ของกฎหมาย Digital Millennium Copyright Act (DMCA)
        </p>

        <Alert
          severity="info"
          icon={<Mail className="h-5 w-5 text-magga-gold" />}
          className="mb-8 rounded-xl border-amber-400/25 bg-amber-400/[0.08] text-[#fafafa]"
        >
          <p className="text-sm">
            ติดต่อแจ้งเรื่องที่:{" "}
            <strong className="text-magga-gold-hover">Facebook @nightsu9</strong>
          </p>
        </Alert>

        <div className="flex flex-col gap-8">
          <Section title="ขั้นตอนในการเขียนคำร้อง DMCA">
            <p className="mb-4">รายละเอียดที่ต้องระบุในคำร้อง DMCA ได้แก่:</p>

            <div className="pl-4">
              <p className="mb-4">
                <strong className="!text-magga-gold">ก) ระบุตัวตน:</strong> แจ้งว่าคุณเป็นเจ้าของลิขสิทธิ์ผลงานหรือสิทธิ์แต่เพียงผู้เดียวที่ถูกละเมิด
                หรือเป็นผู้ที่ได้รับมอบอำนาจให้กระทำการแทนเจ้าของ พร้อมแนบลายเซ็นจริงหรือลายเซ็นอิเล็กทรอนิกส์
              </p>

              <p className="mb-4">
                <strong className="!text-magga-gold">ข) ระบุผลงาน:</strong> ระบุผลงานที่คุณเชื่อว่าถูกละเมิดลิขสิทธิ์ หากมีหลายผลงาน ให้ระบุเป็นรายการ
              </p>

              <p className="mb-4">
                <strong className="!text-magga-gold">
                  ค) ระบุตำแหน่งของเนื้อหาที่ละเมิดลิขสิทธิ์:
                </strong>{" "}
                ระบุ URL ของหน้าที่ละเมิดลิขสิทธิ์ในเว็บไซต์
                ห้ามส่งไฟล์แนบใดๆ เช่น รูปภาพ หรือไฟล์ PDF ให้ใส่ URL ทั้งหมดในเนื้อหาจดหมาย เพื่อการดำเนินการที่รวดเร็วยิ่งขึ้น
              </p>

              <p className="mb-4">
                <strong className="!text-magga-gold">ง) ข้อมูลติดต่อของคุณ:</strong> ระบุชื่อ ที่อยู่ และอีเมล
                หากกระทำการแทนเจ้าของลิขสิทธิ์ ให้ระบุความเกี่ยวข้องของคุณ (เช่น ทนายความ, ตัวแทน)
              </p>

              <p className="mb-4">
                <strong className="!text-magga-gold">จ) ยืนยันว่าคุณเชื่อโดยสุจริต:</strong> ระบุว่าคุณเชื่อโดยสุจริตว่าการใช้เนื้อหาดังกล่าวไม่ได้รับอนุญาตจากเจ้าของลิขสิทธิ์
                ตัวแทน หรือไม่ชอบด้วยกฎหมาย
              </p>

              <p className="mb-4">
                <strong className="!text-magga-gold">ฉ) ยืนยันความถูกต้องของข้อมูล:</strong> ระบุข้อความต่อไปนี้เพื่อรับรองความถูกต้องของข้อมูลภายใต้บทลงโทษของการให้การเท็จ:
              </p>

              <div className="mb-4 rounded-xl border border-white/[0.08] bg-[#141416] p-4">
                <p className="!mb-0 text-sm text-magga-text-secondary">
                  "I swear, under penalty of perjury, that the information in the notification is accurate and that I am the (copyright) owner
                  or am authorized to act on behalf of the owner of an exclusive right that is allegedly infringed."
                </p>
              </div>
            </div>
          </Section>

          <Divider />

          <Section title="ข้อกำหนดเพิ่มเติม">
            <Alert
              severity="warning"
              className="mb-6 rounded-xl border-amber-500/25 bg-amber-500/[0.08]"
            >
              <p className="!mb-0 text-sm text-[#fcd34d]">
                คำร้องจะต้องมีครบทั้ง 6 ข้อ หากข้อมูลไม่ครบถ้วน จะไม่สามารถดำเนินการได้
              </p>
            </Alert>
            <p className="mb-4">
              ตามที่ระบุไว้ในกฎหมาย 17 U.S. Code § 512(c)(3):
            </p>
            <blockquote className="border-l-2 border-white/[0.08] pl-4 text-sm text-magga-text-secondary">
              (B) คำร้องที่ไม่สมบูรณ์ - หากเนื้อหาหรือกิจกรรมที่ถูกอ้างว่าละเมิดลิขสิทธิ์
              ไม่สอดคล้องกับข้อกำหนดในอนุมาตรา (A) อย่างมีนัยสำคัญ จะไม่ได้รับการพิจารณาภายใต้ย่อหน้า (1)(C)...
            </blockquote>
            <p className="mt-4 font-semibold text-magga-gold">
              กรุณาเขียนคำร้องเป็นภาษาอังกฤษ
            </p>
          </Section>

          <Divider />

          <Section title="การดำเนินการหลังจากได้รับคำร้อง">
            <p className="mb-4">
              คำร้องที่กรอกข้อมูลถูกต้อง จะถูกดำเนินการลบเนื้อหา 100%
              หาก MAGGA ได้รับแจ้งการละเมิดลิขสิทธิ์ที่ถูกต้อง จะดำเนินการลบเนื้อหาที่ละเมิดอย่างรวดเร็ว
            </p>
            <p>
              อย่างไรก็ตาม MAGGA จะไม่ส่งการยืนยันการดำเนินการลบเนื้อหาซ้ำให้แก่ผู้แจ้ง
              โปรดให้เวลาที่เหมาะสมในการตรวจสอบกรณี หากไม่มีการดำเนินการใดๆ ภายในระยะเวลาที่เหมาะสม โปรดติดต่อเราอีกครั้งเพื่อตรวจสอบซ้ำ
            </p>
          </Section>

          <Divider />

          <Section title="นโยบายและข้อมูลเพิ่มเติม">
            <ul>
              <li>MAGGA เป็นเว็บไซต์ที่ให้บริการด้านการอ่านและเผยแพร่เนื้อหาที่เกี่ยวข้องกับการ์ตูนแปลไทย</li>
              <li>
                ลิงก์และรูปภาพที่ปรากฏในเว็บไซต์ อาจเป็นการอ้างอิงจากแหล่งข้อมูลที่เผยแพร่บนเครือข่ายอินเทอร์เน็ต
                โดยถูกนำเสนอในลักษณะ "ตามสภาพที่เป็นอยู่" (as is) เว็บไซต์ไม่สามารถรับประกันความถูกต้อง ครบถ้วน หรือความทันสมัยของข้อมูลเหล่านั้นได้
              </li>
              <li>
                เว็บไซต์อนุญาตให้ผู้ใช้งานทั่วไปและผู้ใช้งานที่ลงทะเบียนส่งข้อมูลหรือความคิดเห็นเข้ามาได้
                โดยข้อมูลดังกล่าวจะถูกเผยแพร่ในรูปแบบ "ตามสภาพที่เป็นอยู่" เช่นเดียวกัน
              </li>
              <li>
                หากมีการแจ้งเรื่องการละเมิดลิขสิทธิ์ เนื้อหานั้นจะต้องถูกพิจารณาผ่านกระบวนการที่เหมาะสม
                และเว็บไซต์อาจดำเนินการลบหรือระงับการเข้าถึงตามสมควร
              </li>
              <li>
                ความคิดเห็น ข้อความ และลิงก์ที่ผู้ใช้งานเผยแพร่ ถือเป็นความรับผิดชอบของผู้ใช้งานแต่ละราย
                เว็บไซต์ขอสงวนสิทธิ์ในการลบ แก้ไข หรือจำกัดการเข้าถึง หากเนื้อหาดังกล่าวไม่เหมาะสม ผิดกฎหมาย หรือมีการร้องเรียนอย่างเป็นทางการ
              </li>
            </ul>
          </Section>
        </div>

        <div className="mt-8 border-t border-white/[0.08] pt-6">
          <p className="text-sm text-magga-text-secondary">
            ติดต่อเรา:{" "}
            <a
              href="https://www.facebook.com/nightsu9/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-magga-gold hover:text-magga-gold-hover"
            >
              Facebook @nightsu9
            </a>
          </p>
        </div>
      </article>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="mb-4 text-xl font-bold text-magga-gold">{title}</h2>
      <div className="text-magga-text-secondary [&_li]:mb-3 [&_li]:leading-[1.75] [&_p]:mb-4 [&_p]:leading-[1.8] [&_strong]:text-[#d4d4d4] [&_ul]:mt-2 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6">
        {children}
      </div>
    </section>
  );
}
