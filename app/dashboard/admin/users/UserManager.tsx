"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  CheckCircle2,
  FileUp,
  MessageSquare,
  ShieldCheck,
  Trash2,
  User,
} from "lucide-react";
import { authFetch } from "@/lib/auth-fetch";
import { useToast } from "@/app/contexts/ToastContext";
import {
  dashboardGhostButtonClass,
  dashboardSelectClass,
  dashboardTableRowClass,
  dashboardTextFieldClass,
} from "@/app/components/dashboard/system";
import DirectoryTableHeader from "@/app/components/dashboard/DirectoryTableHeader";
import { directoryColumns } from "@/app/components/dashboard/directory-list-layout";
import {
  Avatar,
  Chip,
  MaggaGlassButton,
  Modal,
  Tooltip,
} from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

type UserWithCounts = {
  id: string;
  name: string | null;
  email: string | null;
  username: string | null;
  image: string | null;
  role: string;
  banned: boolean;
  banReason?: string | null;
  bannedAt?: Date | null;
  createdAt: Date;
  _count: {
    comments: number;
    submissions: number;
  };
};

type UserManagerProps = {
  initialUsers: UserWithCounts[];
};

export default function UserManager({ initialUsers }: UserManagerProps) {
  const router = useRouter();
  const { showSuccess, showError } = useToast();
  const [users, setUsers] = useState<UserWithCounts[]>(initialUsers);

  const [isLoading, setIsLoading] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [userToDelete, setUserToDelete] = useState<UserWithCounts | null>(null);

  // Ban State
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [userToBan, setUserToBan] = useState<UserWithCounts | null>(null);
  const [banReason, setBanReason] = useState("");
  const banReasonInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setUsers(initialUsers);
  }, [initialUsers]);

  useEffect(() => {
    if (!banDialogOpen) return;
    const frame = requestAnimationFrame(() => {
      banReasonInputRef.current?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [banDialogOpen]);

  const filteredUsers = users;

  const totalAdmins = users.filter((user) => user.role === "admin").length;
  const suspendedUsers = users.filter((user) => user.banned).length;
  const totalComments = users.reduce(
    (sum, user) => sum + user._count.comments,
    0,
  );
  const totalSubmissions = users.reduce(
    (sum, user) => sum + user._count.submissions,
    0,
  );

  // Handle role change
  const handleRoleChange = async (userId: string, newRole: string) => {
    setIsLoading(true);

    try {
      const response = await authFetch("/api/admin/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId, role: newRole }),
      });

      if (!response.ok) {
        const res = await response.json();
        throw new Error(res.error || "อัปเดตไม่สำเร็จ");
      }

      showSuccess("อัปเดตบทบาทเรียบร้อย");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "เกิดข้อผิดพลาด");
    } finally {
      setIsLoading(false);
    }
  };

  // Handle delete
  const handleDeleteClick = (user: UserWithCounts) => {
    setUserToDelete(user);
    setDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!userToDelete) return;

    setIsLoading(true);
    try {
      const response = await authFetch(`/api/admin/users/${userToDelete.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const res = await response.json();
        throw new Error(res.error || "ลบไม่สำเร็จ");
      }

      setDeleteDialogOpen(false);
      setUserToDelete(null);
      showSuccess("ลบผู้ใช้เรียบร้อย");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to delete user.");
      setDeleteDialogOpen(false);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Ban
  const handleBanClick = (user: UserWithCounts) => {
    setUserToBan(user);
    setBanReason("");
    setBanDialogOpen(true);
  };

  const handleBanConfirm = async () => {
    if (!userToBan) return;
    setIsLoading(true);
    try {
      const response = await authFetch(`/api/admin/users/${userToBan.id}/ban`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ banReason }),
      });

      if (!response.ok) throw new Error("Failed to ban user.");

      showSuccess(`ระงับบัญชี ${userToBan.name} เรียบร้อย`);
      router.refresh();
      setBanDialogOpen(false);
      setUserToBan(null);
    } catch {
      showError("เกิดข้อผิดพลาดขณะระงับบัญชี");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUnban = async (user: UserWithCounts) => {
    if (!confirm(`ต้องการยกเลิกการระงับ ${user.name} หรือไม่?`)) return;

    setIsLoading(true);
    try {
      const response = await authFetch(`/api/admin/users/${user.id}/ban`, {
        method: "DELETE",
      });

      if (!response.ok) throw new Error("ยกเลิกการระงับไม่สำเร็จ");

      showSuccess(`ยกเลิกการระงับ ${user.name} เรียบร้อย`);
      router.refresh();
    } catch {
      showError("เกิดข้อผิดพลาดขณะยกเลิกการระงับ");
    } finally {
      setIsLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return new Date(date).toLocaleDateString("th-TH", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "Asia/Bangkok",
    });
  };

  return (
    <>
      <div className="overflow-hidden rounded-[10px] border border-white/[0.08] bg-[#17181c]">
        <DirectoryTableHeader kind="users" count={filteredUsers.length}>
          <div
            role="group"
            aria-label="สรุปเฉพาะผู้ใช้ในหน้านี้"
            className="flex w-full flex-wrap items-center gap-2 md:w-auto"
          >
            <span className="text-xs text-[#a1a1aa]">เฉพาะหน้านี้</span>
            <Chip
              tone="gold"
              label={`แอดมิน ${totalAdmins}`}
              className="min-w-[84px] justify-center tabular-nums"
            />
            <Chip
              tone="danger"
              label={`ระงับ ${suspendedUsers}`}
              className="min-w-[84px] justify-center tabular-nums"
            />
            <Chip
              tone="info"
              label={`คอมเมนต์ ${totalComments.toLocaleString()}`}
              className="min-w-[84px] justify-center tabular-nums"
            />
            <Chip
              tone="gold"
              label={`การฝากลง ${totalSubmissions.toLocaleString()}`}
              className="min-w-[84px] justify-center tabular-nums"
            />
          </div>
        </DirectoryTableHeader>

        <div className="overflow-x-auto">
          <table
            className="admin-work-table min-[900px]:min-w-[1040px] min-[900px]:[&_tbody_tr]:h-[72px] min-[900px]:[&_td]:px-3 min-[900px]:[&_th]:px-3"
            aria-label="รายการผู้ใช้"
          >
            <colgroup>
              {directoryColumns.users.map((width, index) => (
                <col key={index} style={{ width }} />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b border-white/[0.08] bg-black/20">
                <th className="py-3 text-left text-xs font-semibold tracking-[0.05em] text-[#a1a1aa]">
                  ผู้ใช้
                </th>
                <th className="py-3 text-left text-xs font-semibold tracking-[0.05em] text-[#a1a1aa]">
                  อีเมล
                </th>
                <th className="py-3 text-left text-xs font-semibold tracking-[0.05em] text-[#a1a1aa]">
                  บทบาท
                </th>
                <th className="py-3 text-left text-xs font-semibold tracking-[0.05em] text-[#a1a1aa]">
                  สถิติ
                </th>
                <th className="py-3 text-left text-xs font-semibold tracking-[0.05em] text-[#a1a1aa]">
                  เข้าร่วมเมื่อ
                </th>
                <th className="py-3 text-right text-xs font-semibold tracking-[0.05em] text-[#a1a1aa]">
                  จัดการ
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.map((user) => {
                const isAdmin = user.role?.toLowerCase() === "admin";
                return (
                  <tr
                    key={user.id}
                    className={cn(
                      dashboardTableRowClass,
                      "border-b-white/[0.04] last:border-b-0",
                    )}
                  >
                    <td data-label="ผู้ใช้">
                      <div className="flex items-center gap-3">
                        <Avatar
                          src={user.image || undefined}
                          alt=""
                          size={36}
                          className="bg-[#404040]"
                        >
                          {user.name?.[0]?.toUpperCase() || user.email?.[0]?.toUpperCase() || "?"}
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[0.95rem] font-medium tracking-[0.01em] text-[#f4f4f5]">
                              {user.name || "ไม่ระบุชื่อ"}
                            </span>
                            {user.banned && (
                              <Chip
                                tone="danger"
                                label="ระงับ"
                                size="sm"
                                className="min-h-[20px] rounded px-1.5 py-0 text-[0.7rem]"
                              />
                            )}
                          </div>
                          {user.username && (
                            <span className="block text-xs text-[#a1a1aa]">
                              @{user.username}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td data-label="อีเมล">
                      <span
                        title={user.email ?? undefined}
                        className="text-sm break-words text-[#a1a1aa]"
                      >
                        {user.email || "-"}
                      </span>
                    </td>

                    <td data-label="บทบาท">
                      <div className="relative inline-flex min-w-[110px] items-center">
                        <span className="pointer-events-none absolute left-2.5 flex items-center">
                          {isAdmin ? (
                            <ShieldCheck className="h-4 w-4 text-[#d97706]" />
                          ) : (
                            <User className="h-4 w-4 text-[#a1a1aa]" />
                          )}
                        </span>
                        <select
                          id={`user-role-${user.id}`}
                          aria-label={`บทบาทของ ${user.name || user.email || "ผู้ใช้"}`}
                          value={user.role}
                          onChange={(e) =>
                            handleRoleChange(user.id, e.target.value)
                          }
                          disabled={isLoading}
                          className={cn(
                            dashboardSelectClass,
                            "min-h-[44px] py-1.5 pl-8 text-xs font-medium",
                            isAdmin
                              ? "border-[#d97706]/30 bg-[#d97706]/12 text-[#f59e0b]"
                              : "bg-[#17181c] text-[#f4f4f5]",
                          )}
                        >
                          <option value="user" className="bg-[#17181c] text-[#f4f4f5]">
                            ผู้ใช้
                          </option>
                          <option value="admin" className="bg-[#17181c] text-[#f4f4f5]">
                            แอดมิน
                          </option>
                        </select>
                      </div>
                    </td>

                    <td data-label="สถิติ">
                      <div className="flex items-center gap-1.5">
                        <Tooltip title="ความคิดเห็น">
                          <Chip
                            tone="gold"
                            size="sm"
                            icon={
                              <MessageSquare className="h-3.5 w-3.5 text-[#d97706]" />
                            }
                            label={user._count.comments}
                            className="font-mono"
                          />
                        </Tooltip>
                        <Tooltip title="การฝากลง">
                          <Chip
                            tone="info"
                            size="sm"
                            icon={
                              <FileUp className="h-3.5 w-3.5 text-[#38bdf8]" />
                            }
                            label={user._count.submissions}
                            className="font-mono"
                          />
                        </Tooltip>
                      </div>
                    </td>

                    <td data-label="สมัครเมื่อ">
                      <span className="font-mono text-xs font-semibold text-[#a1a1aa]">
                        {formatDate(user.createdAt)}
                      </span>
                    </td>

                    <td data-label="จัดการ" className="text-right">
                      <div className="inline-flex flex-nowrap items-center justify-end gap-1">
                        {user.banned ? (
                          <Tooltip
                            title={`ยกเลิกการระงับ (เหตุผล: ${user.banReason || "-"})`}
                          >
                            <button
                              type="button"
                              aria-label={`ยกเลิกการระงับผู้ใช้ ${user.name || user.email}`}
                              onClick={() => handleUnban(user)}
                              disabled={isLoading}
                              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#10b981] transition hover:bg-[#10b981]/12 disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </button>
                          </Tooltip>
                        ) : (
                          <Tooltip title="ระงับการใช้งาน">
                            <button
                              type="button"
                              aria-label={`ระงับผู้ใช้ ${user.name || user.email}`}
                              onClick={() => handleBanClick(user)}
                              disabled={isLoading}
                              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-[#ef4444]/10 hover:text-[#ef4444] disabled:cursor-not-allowed disabled:opacity-45"
                            >
                              <Ban className="h-4 w-4" />
                            </button>
                          </Tooltip>
                        )}

                        <Tooltip title="ลบผู้ใช้">
                          <button
                            type="button"
                            aria-label={`ลบผู้ใช้ ${user.name || user.email}`}
                            onClick={() => handleDeleteClick(user)}
                            disabled={isLoading}
                            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#a1a1aa] transition hover:bg-[#ef4444]/10 hover:text-[#ef4444] disabled:cursor-not-allowed disabled:opacity-45"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </Tooltip>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredUsers.length === 0 && (
                <tr>
                  <td
                    colSpan={6}
                    className="py-12 text-center text-sm text-[#a1a1aa]"
                  >
                    ไม่พบผู้ใช้ในหน้านี้
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Ban Dialog */}
      <Modal
        open={banDialogOpen}
        onClose={() => setBanDialogOpen(false)}
        title="ระงับบัญชีผู้ใช้นี้?"
        maxWidth="xs"
      >
        <div className="px-5 py-4">
          <p className="mb-4 text-sm leading-[1.75] font-medium text-[#a1a1aa]">
            ระบุเหตุผลสำหรับการระงับบัญชีของ &quot;
            {userToBan?.name || userToBan?.email}&quot;
            เพื่อให้ตรวจสอบย้อนหลังได้ ชัดเจน
          </p>
          <div>
            <label
              htmlFor="user-ban-reason"
              className="mb-1.5 block text-xs font-bold text-[#a1a1aa]"
            >
              เหตุผล
            </label>
            <input
              ref={banReasonInputRef}
              id="user-ban-reason"
              type="text"
              value={banReason}
              onChange={(e) => setBanReason(e.target.value)}
              className={dashboardTextFieldClass}
            />
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] bg-black/20 px-5 py-3.5">
          <button
            type="button"
            onClick={() => setBanDialogOpen(false)}
            className={cn(dashboardGhostButtonClass, "min-h-[40px]")}
          >
            ยกเลิก
          </button>
          <MaggaGlassButton
            tone="danger"
            size="md"
            onClick={handleBanConfirm}
            disabled={!banReason.trim() || isLoading}
            className="rounded-[10px] px-6"
          >
            ยืนยันการระงับ
          </MaggaGlassButton>
        </div>
      </Modal>

      {/* Delete Dialog */}
      <Modal
        open={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        title="ยืนยันการลบ?"
        maxWidth="xs"
      >
        <div className="px-5 py-4">
          <p className="mb-2 text-sm leading-[1.75] font-medium text-[#a1a1aa]">
            คุณต้องการลบผู้ใช้ &quot;
            {userToDelete?.name || userToDelete?.email}&quot; ใช่หรือไม่
          </p>
          <p className="text-xs font-semibold tracking-[0.02em] text-[#ef4444]">
            การกระทำนี้จะลบข้อมูลที่เกี่ยวข้องทั้งหมดถาวร
          </p>
        </div>
        <div className="flex items-center justify-end gap-2 border-t border-white/[0.08] bg-black/20 px-5 py-3.5">
          <button
            type="button"
            onClick={() => setDeleteDialogOpen(false)}
            className={cn(dashboardGhostButtonClass, "min-h-[40px]")}
          >
            ยกเลิก
          </button>
          <MaggaGlassButton
            tone="danger"
            size="md"
            onClick={handleDeleteConfirm}
            disabled={isLoading}
            className="rounded-[10px] px-6"
          >
            ลบผู้ใช้
          </MaggaGlassButton>
        </div>
      </Modal>
    </>
  );
}
