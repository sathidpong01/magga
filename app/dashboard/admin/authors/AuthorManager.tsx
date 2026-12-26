"use client";

import { useState, useEffect, useRef } from "react";
import { enrichUnchangedItem } from "@/lib/form-metadata";
import { useRouter } from "next/navigation";
import type { InferSelectModel } from "drizzle-orm";
import type { authors } from "@/db/schema";
import {
  ExternalLink,
  Link2,
  Pencil,
  Plus,
  Trash2,
  Wand2,
} from "lucide-react";
import { useToast } from "@/app/contexts/ToastContext";
import {
  dashboardGhostButtonClass,
  dashboardSecondaryButtonClass,
  dashboardSurfaceClass,
  dashboardTableRowClass,
  dashboardTextFieldClass,
} from "@/app/components/dashboard/system";
import DirectoryTableHeader from "@/app/components/dashboard/DirectoryTableHeader";
import { authorSocialLinks, authorLinkLabel } from "@/lib/author-social-links";
import { directoryColumns } from "@/app/components/dashboard/directory-list-layout";
import {
  Avatar,
  MaggaGlassButton,
  Modal,
  Spinner,
  Tooltip,
} from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

type Author = InferSelectModel<typeof authors>;

type SocialLink = {
  url: string;
  label: string;
  icon: string;
};

type AuthorManagerProps = {
  initialAuthors: Author[];
};

export default function AuthorManager({ initialAuthors }: AuthorManagerProps) {
  const router = useRouter();
  const [editorOpen, setEditorOpen] = useState(false);
  const [authors, setAuthors] = useState<Author[]>(initialAuthors);
  const { showSuccess, showError } = useToast();
  const [editingAuthor, setEditingAuthor] = useState<Author | null>(null);
  const [name, setName] = useState("");
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([
    { url: "", label: "", icon: "" },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState<number | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [authorToDelete, setAuthorToDelete] = useState<Author | null>(null);
  const enrichmentGeneration = useRef(0);
  const savePending = useRef(false);

  useEffect(() => {
    setAuthors(initialAuthors);
  }, [initialAuthors]);

  // Auto-fetch metadata from URL
  const handleAutoFetch = async (index: number) => {
    const link = socialLinks[index];
    if (!link.url) return;
    const generation = ++enrichmentGeneration.current;

    setIsFetching(index);

    try {
      const res = await fetch(
        `/api/metadata?url=${encodeURIComponent(link.url)}`,
      );
      if (!res.ok) throw new Error("ไม่สามารถดึงข้อมูลได้");
      const data = await res.json();

      if (generation !== enrichmentGeneration.current) return;
      setSocialLinks((current) => enrichUnchangedItem(current, link, data));
    } catch {
      if (generation === enrichmentGeneration.current)
        showError("ไม่สามารถดึงข้อมูลจาก URL นี้ได้");
    } finally {
      if (generation === enrichmentGeneration.current) setIsFetching(null);
    }
  };

  const addSocialLink = () => {
    setSocialLinks((current) => [...current, { url: "", label: "", icon: "" }]);
  };

  const removeSocialLink = (index: number) => {
    if (socialLinks.length > 1) {
      setSocialLinks((current) => current.filter((_, i) => i !== index));
    }
  };

  const updateSocialLink = (
    index: number,
    field: keyof SocialLink,
    value: string,
  ) => {
    setSocialLinks((current) =>
      current.map((link, i) =>
        i === index ? { ...link, [field]: value } : link,
      ),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savePending.current) return;
    savePending.current = true;
    enrichmentGeneration.current++;
    setIsFetching(null);
    setIsLoading(true);

    // Filter out empty links and prepare data
    const validLinks = socialLinks.filter((link) => link.url.trim() !== "");
    const profileUrl = validLinks.length > 0 ? validLinks[0].url : null;

    const url = editingAuthor
      ? `/api/authors/${editingAuthor.id}`
      : "/api/authors";
    const method = editingAuthor ? "PUT" : "POST";

    try {
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          profileUrl,
          socialLinks:
            validLinks.length > 0 ? JSON.stringify(validLinks) : null,
        }),
      });

      if (!response.ok) {
        const res = await response.json();
        throw new Error(res.error || "บันทึกไม่สำเร็จ");
      }

      showSuccess(
        editingAuthor ? "อัปเดตผู้แต่งเรียบร้อย" : "เพิ่มผู้แต่งเรียบร้อย",
      );
      resetForm();
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      savePending.current = false;
      setIsLoading(false);
    }
  };

  const resetForm = () => {
    setEditorOpen(false);
    enrichmentGeneration.current++;
    setIsFetching(null);
    setName("");
    setSocialLinks([{ url: "", label: "", icon: "" }]);
    setEditingAuthor(null);
  };

  const handleEdit = (author: Author) => {
    if (savePending.current) return;
    setEditorOpen(true);
    enrichmentGeneration.current++;
    setIsFetching(null);
    setEditingAuthor(author);
    setName(author.name);

    const links = authorSocialLinks(author);
    setSocialLinks(links.length ? links : [{ url: "", label: "", icon: "" }]);
  };

  const handleDeleteClick = (author: Author) => {
    setAuthorToDelete(author);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!authorToDelete) return;
    try {
      const response = await fetch(`/api/authors/${authorToDelete.id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error("ลบไม่สำเร็จ");
      setDeleteDialogOpen(false);
      setAuthorToDelete(null);
      showSuccess("ลบผู้แต่งเรียบร้อย");
      router.refresh();
    } catch {
      showError("ไม่สามารถลบผู้แต่งได้");
      setDeleteDialogOpen(false);
    }
  };

  return (
    <>
      {/* Editor Modal */}
      <Modal
        open={editorOpen}
        onClose={() => {
          if (!isLoading) resetForm();
        }}
        disableBackdropClose={isLoading}
        maxWidth="md"
        ariaLabel={editingAuthor ? "แก้ไขผู้แต่ง" : "เพิ่มผู้แต่ง"}
      >
        <div className="p-5">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <h2
              id="author-editor-title"
              className="text-base font-semibold tracking-[0.03em] text-[#f4f4f5]"
            >
              {editingAuthor ? "แก้ไขผู้แต่ง" : "เพิ่มผู้แต่ง"}
            </h2>
            <div className="flex items-center gap-2">
              {editingAuthor && (
                <button
                  type="button"
                  onClick={resetForm}
                  disabled={isLoading}
                  className={cn(
                    dashboardSecondaryButtonClass,
                    "min-h-[40px] px-3.5 text-xs text-[#a1a1aa]",
                  )}
                >
                  ยกเลิก
                </button>
              )}
              <MaggaGlassButton
                type="submit"
                form="author-form"
                tone="gold"
                size="md"
                disabled={isLoading || !name}
                iconPosition="start"
                icon={
                  isLoading ? (
                    <Spinner size={16} className="text-[#141416]" />
                  ) : editingAuthor ? (
                    <Pencil className="h-4 w-4" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )
                }
                className="min-w-[100px] rounded-[10px]"
              >
                {editingAuthor ? "บันทึกการแก้ไข" : "เพิ่ม"}
              </MaggaGlassButton>
            </div>
          </div>

          <form id="author-form" onSubmit={handleSubmit}>
            <fieldset disabled={isLoading} className="m-0 min-w-0 border-0 p-0">
              <div className="flex flex-col gap-5">
                {/* Author Name */}
                <div>
                  <label
                    htmlFor="author-name"
                    className="mb-1.5 block text-xs font-bold text-[#a1a1aa]"
                  >
                    ชื่อผู้แต่ง *
                  </label>
                  <input
                    id="author-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    placeholder="ชื่อผู้แต่งหรือชื่อปากกา..."
                    className={dashboardTextFieldClass}
                  />
                </div>

                {/* Social Links Section */}
                <div>
                  <h3 className="mb-3 text-xs font-semibold text-[#a1a1aa]">
                    ช่องทางโซเชียล
                  </h3>

                  <div className="flex flex-col gap-3">
                    {socialLinks.map((link, index) => (
                      <div
                        key={index}
                        className="rounded-[12px] border border-white/[0.06] bg-white/[0.02] p-4"
                      >
                        <div className="flex flex-col gap-3 md:flex-row md:items-end">
                          <div className="min-w-0 flex-[2]">
                            <label className="mb-1 block text-xs text-[#a1a1aa]">
                              URL
                            </label>
                            <div className="relative flex items-center">
                              <Link2 className="pointer-events-none absolute left-3 h-4 w-4 text-[#71717a]" />
                              <input
                                type="text"
                                value={link.url}
                                onChange={(e) =>
                                  updateSocialLink(index, "url", e.target.value)
                                }
                                placeholder="https://twitter.com/... หรือ pixiv.net/..."
                                aria-label={`URL ช่องทาง ${index + 1}`}
                                className={cn(dashboardTextFieldClass, "pl-9")}
                              />
                            </div>
                          </div>

                          <div className="min-w-0 flex-1">
                            <label className="mb-1 block text-xs text-[#a1a1aa]">
                              ป้ายชื่อ
                            </label>
                            <input
                              type="text"
                              value={link.label}
                              onChange={(e) =>
                                updateSocialLink(index, "label", e.target.value)
                              }
                              placeholder="ชื่อที่แสดง (เช่น Twitter)"
                              aria-label={`ชื่อที่แสดงช่องทาง ${index + 1}`}
                              className={dashboardTextFieldClass}
                            />
                          </div>

                          <div className="min-w-0 flex-1">
                            <label className="mb-1 block text-xs text-[#a1a1aa]">
                              URL ไอคอน
                            </label>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                value={link.icon}
                                onChange={(e) =>
                                  updateSocialLink(index, "icon", e.target.value)
                                }
                                placeholder="วาง URL ไอคอน"
                                aria-label={`URL ไอคอนช่องทาง ${index + 1}`}
                                className={dashboardTextFieldClass}
                              />
                              {link.icon ? (
                                <Avatar src={link.icon} alt="" size={28} />
                              ) : null}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5 pb-0.5">
                            <Tooltip title="ดึงชื่อและไอคอนอัตโนมัติ">
                              <button
                                type="button"
                                aria-label={`ดึงชื่อและไอคอนอัตโนมัติ ช่องทาง ${index + 1}`}
                                onClick={() => handleAutoFetch(index)}
                                disabled={!link.url || isFetching === index}
                                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-[#24242a] text-[#a1a1aa] transition hover:bg-[#17181c] hover:text-[#f59e0b] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                {isFetching === index ? (
                                  <Spinner size={16} />
                                ) : (
                                  <Wand2 className="h-4 w-4" />
                                )}
                              </button>
                            </Tooltip>
                            {socialLinks.length > 1 && (
                              <Tooltip title="ลบช่องทางนี้">
                                <button
                                  type="button"
                                  aria-label={`ลบช่องทาง ${index + 1}`}
                                  onClick={() => removeSocialLink(index)}
                                  className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg bg-[#ef4444]/10 text-[#ef4444] transition hover:bg-[#ef4444] hover:text-white"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </Tooltip>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={addSocialLink}
                    className="mt-3 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] border border-white/10 px-3.5 py-1.5 text-xs font-bold text-[#d97706] transition hover:border-[#d97706] hover:bg-[#d97706]/12"
                  >
                    <Plus className="h-4 w-4" />
                    เพิ่มช่องทาง
                  </button>
                </div>
              </div>
            </fieldset>
          </form>
        </div>

        <div className="flex justify-end border-t border-white/[0.08] bg-black/20 px-5 py-3">
          <button
            type="button"
            disabled={isLoading}
            onClick={resetForm}
            className={cn(dashboardGhostButtonClass, "min-h-[40px]")}
          >
            ปิด
          </button>
        </div>
      </Modal>

      {/* Authors List */}
      <div className={cn(dashboardSurfaceClass, "overflow-hidden")}>
        <DirectoryTableHeader kind="authors" count={authors.length}>
          <MaggaGlassButton
            tone="gold"
            size="md"
            iconPosition="start"
            icon={<Plus className="h-4 w-4" />}
            className="min-h-[44px] rounded-[10px]"
            onClick={() => {
              resetForm();
              setEditorOpen(true);
            }}
          >
            เพิ่มผู้แต่ง
          </MaggaGlassButton>
        </DirectoryTableHeader>

        <div className="overflow-x-auto">
          <table
            className="admin-work-table min-[900px]:[&_tbody_tr]:h-[72px] min-[900px]:[&_td]:px-3 min-[900px]:[&_th]:px-3"
            aria-label="รายการผู้แต่ง"
          >
            <colgroup>
              {directoryColumns.authors.map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b border-white/[0.08] bg-black/20">
                <th className="py-3 text-left text-xs font-semibold text-[#a1a1aa]">
                  ชื่อ
                </th>
                <th className="py-3 text-left text-xs font-semibold text-[#a1a1aa]">
                  ช่องทาง
                </th>
                <th className="py-3 text-right text-xs font-semibold text-[#a1a1aa]">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody>
              {authors.map((author) => {
                const links = authorSocialLinks(author);
                return (
                  <tr
                    key={author.id}
                    className={cn(dashboardTableRowClass, "last:border-b-0")}
                  >
                    <td data-label="ผู้แต่ง">
                      <span
                        title={author.name}
                        className="block font-medium break-words text-[#f4f4f5]"
                      >
                        {author.name}
                      </span>
                    </td>
                    <td data-label="ช่องทาง">
                      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
                        {links.length > 0 ? (
                          links.map((link, i) => (
                            <a
                              key={i}
                              href={link.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              title={authorLinkLabel(link)}
                              className="inline-flex min-h-[44px] max-w-full items-center gap-1.5 rounded-md bg-[#24242a] px-2.5 text-xs font-medium text-[#a1a1aa] no-underline transition hover:bg-[#17181c] hover:text-[#f4f4f5] md:min-h-[32px]"
                            >
                              {link.icon ? (
                                <Avatar src={link.icon} alt="" size={16} />
                              ) : (
                                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                              )}
                              <span className="max-w-[220px] truncate">
                                {authorLinkLabel(link)}
                              </span>
                            </a>
                          ))
                        ) : (
                          <span className="text-sm text-[#a1a1aa]">
                            ไม่มีข้อมูล
                          </span>
                        )}
                      </div>
                    </td>
                    <td data-label="จัดการ" className="text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <Tooltip title="แก้ไข">
                          <button
                            type="button"
                            onClick={() => handleEdit(author)}
                            aria-label={`แก้ไขผู้แต่ง ${author.name}`}
                            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-white/[0.06] hover:text-[#f4f4f5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
                          >
                            <Pencil aria-hidden="true" className="h-4 w-4" />
                          </button>
                        </Tooltip>
                        <Tooltip title="ลบผู้แต่ง">
                          <button
                            type="button"
                            onClick={() => handleDeleteClick(author)}
                            aria-label={`ลบผู้แต่ง ${author.name}`}
                            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-[#ef4444]/10 hover:text-[#ef4444] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover"
                          >
                            <Trash2 aria-hidden="true" className="h-4 w-4" />
                          </button>
                        </Tooltip>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {authors.length === 0 && (
                <tr>
                  <td
                    colSpan={3}
                    className="py-12 text-center text-sm text-[#a1a1aa]"
                  >
                    ยังไม่มีผู้แต่ง กรุณาเพิ่มรายการแรกด้านบน
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Delete Dialog */}
      <Modal
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="ยืนยันการลบ"
        maxWidth="xs"
      >
        <div className="px-5 py-4">
          <p className="text-sm font-semibold text-[#d4d4d4]">
            ต้องการลบผู้แต่ง &quot;{authorToDelete?.name}&quot; ใช่หรือไม่?
          </p>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] bg-black/20 px-5 py-3.5">
          <button
            type="button"
            onClick={() => setDeleteDialogOpen(false)}
            className={cn(dashboardGhostButtonClass, "min-h-[40px] text-xs")}
          >
            ยกเลิก
          </button>
          <MaggaGlassButton
            tone="danger"
            size="md"
            onClick={handleDeleteConfirm}
            className="rounded-[10px] px-6"
          >
            ลบ
          </MaggaGlassButton>
        </div>
      </Modal>
    </>
  );
}
