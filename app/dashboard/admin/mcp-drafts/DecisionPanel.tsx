'use client';

import { useState } from 'react';
import { authorAction } from './AuthorLinkSummary';
import { tagAction } from './TagSummary';
import { categoryAction } from './CategorySummary';
import ApprovalSelector from './ApprovalSelector';
import {
  approvalSelectionIsValid,
  fullApprovalSelection,
  selectedItemCount,
  type ApprovalSelection,
  type DraftKind,
} from '@/lib/mcp/approval-selection';
import { useRouter } from 'next/navigation';
import {
  Alert,
  MaggaGlassActionButton,
  MaggaGlassButton,
  Modal,
  maggaGhostBtnClass,
} from '@/app/components/ui/primitives';

type Review = {
  draft_id: string;
  kind: DraftKind;
  status: string;
  proposal: Record<string, unknown>;
  current: Record<string, unknown>;
  sources: { url: string; confidence: number }[];
  review_token: string;
};

export default function DecisionPanel({
  draftId,
  targetName,
  status,
}: {
  draftId: string;
  targetName: string;
  status: string;
}) {
  const router = useRouter();
  const [action, setAction] = useState<'apply' | 'reject' | null>(null);
  const [review, setReview] = useState<Review | null>(null);
  const [selection, setSelection] = useState<ApprovalSelection>({});
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState('');
  const [cachePending, setCachePending] = useState(false);

  async function open(next: 'apply' | 'reject') {
    setAction(next);
    setReview(null);
    setSelection({});
    setChecked(false);
    setError('');
    setBusy(true);
    setResult('');
    try {
      const response = await fetch(`/api/admin/mcp-drafts/${draftId}`, { cache: 'no-store' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      if (data.status !== 'pending') {
        throw new Error('ข้อเสนอนี้ถูกพิจารณาแล้ว กรุณาโหลดข้อมูลล่าสุด');
      }
      setReview(data);
      if (next === 'apply') setSelection(fullApprovalSelection(data.kind, data.proposal));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'โหลดข้อเสนอไม่ได้');
    } finally {
      setBusy(false);
    }
  }

  async function confirm() {
    if (
      !review ||
      !action ||
      !checked ||
      busy ||
      (action === 'apply' && !approvalSelectionIsValid(review.kind, selection))
    ) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const response = await fetch(`/api/admin/mcp-drafts/${draftId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          review_token: review.review_token,
          confirm: true,
          ...(action === 'apply' ? { selection } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error);
      setCachePending(!!data.cache_refresh_pending);
      setResult(
        action === 'apply'
          ? 'อนุมัติและนำข้อมูลที่เลือกไปใช้แล้ว'
          : 'ปฏิเสธข้อเสนอแล้ว ข้อมูลเดิมยังคงอยู่'
      );
      setAction(null);
      setReview(null);
      router.refresh();
    } catch (e) {
      const message =
        e instanceof Error ? e.message : 'ไม่ทราบผลการบันทึก กรุณาโหลดข้อมูลล่าสุดก่อนทำซ้ำ';
      setError(message);
      setChecked(false);
      if (action === 'apply') {
        throw e;
      }
    } finally {
      setBusy(false);
    }
  }

  const isCategory =
    review?.kind === 'manga_metadata' && typeof review.proposal.category_name === 'string';
  const applyLabel =
    review?.kind === 'manga_author'
      ? 'สร้างผู้แต่งและผูกกับเรื่อง'
      : review?.kind === 'author_links'
        ? authorAction(review.proposal)
        : review?.kind === 'manga_tags'
          ? tagAction(review.current, review.proposal)
          : isCategory
            ? categoryAction(review.current)
            : 'บันทึกข้อเสนอ';
  const validSelection = review ? approvalSelectionIsValid(review.kind, selection) : false;
  const selectedCount = selectedItemCount(selection);

  if (status !== 'pending' && !result) return null;

  return (
    <div className="my-6">
      {result && (
        <Alert severity={cachePending ? 'warning' : 'success'} className="mb-4">
          {result}
          {cachePending
            ? ' แต่การรีเฟรช cache ยังไม่สำเร็จ ข้อมูลในฐานข้อมูลถูกบันทึกแล้ว'
            : ''}
        </Alert>
      )}
      {status === 'pending' && (
        <>
          <p className="mb-4 text-sm text-[#a1a1aa]">อนุมัติแล้วจะบันทึกข้อมูลจริง</p>
          <div className="flex flex-wrap items-center gap-2.5">
            <MaggaGlassButton
              tone="gold"
              disabled={busy || !!result}
              onClick={() => void open('apply')}
              className="rounded-[10px]"
            >
              ตรวจและอนุมัติ
            </MaggaGlassButton>
            <button
              type="button"
              disabled={busy || !!result}
              onClick={() => void open('reject')}
              className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-[10px] border border-red-500/40 bg-transparent px-4 py-2 text-sm font-semibold text-red-400 transition hover:border-red-500 hover:bg-red-500/10 disabled:cursor-not-allowed disabled:opacity-45"
            >
              ปฏิเสธข้อเสนอ
            </button>
          </div>
        </>
      )}

      <Modal
        open={action !== null}
        onClose={() => {
          if (!busy) {
            setAction(null);
            setReview(null);
          }
        }}
        disableBackdropClose={busy}
        maxWidth="sm"
        title={`${action === 'apply' ? applyLabel : 'ปฏิเสธข้อเสนอ'} · ${targetName}`}
      >
        <div className="border-b border-white/[0.08] px-5 py-4">
          {busy && !review && (
            <p role="status" className="text-sm text-[#a1a1aa]">
              กำลังอ่านข้อมูลล่าสุด…
            </p>
          )}
          {error && (
            <Alert severity="error" className="mb-4">
              {error}
            </Alert>
          )}
          {review && (
            <>
              {action === 'reject' ? (
                <p className="mb-4 text-sm text-[#f4f4f5]">
                  ปฏิเสธข้อเสนอนี้ ข้อมูลเดิมคงอยู่
                </p>
              ) : (
                <>
                  <ApprovalSelector
                    kind={review.kind}
                    proposal={review.proposal}
                    selection={selection}
                    onChange={setSelection}
                  />
                  <p className="my-4 text-sm text-[#a1a1aa]">
                    แหล่งอ้างอิงยังไม่ยืนยัน · บันทึกข้อมูลจริงเมื่อยืนยัน
                  </p>
                </>
              )}
              <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm text-[#f4f4f5]">
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={busy}
                  onChange={e => setChecked(e.target.checked)}
                  className="h-4 w-4 cursor-pointer rounded border-white/20 bg-[#17181c] accent-[#d97706] disabled:cursor-not-allowed"
                />
                <span>
                  {action === 'apply' ? 'ตรวจข้อมูลที่เลือกแล้ว' : 'ยืนยันปฏิเสธข้อเสนอนี้'}
                </span>
              </label>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 px-5 py-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setAction(null);
              setReview(null);
            }}
            className={maggaGhostBtnClass}
          >
            ยกเลิก
          </button>

          {action === 'apply' ? (
            <MaggaGlassActionButton
              tone="gold"
              disabled={!review || !checked || busy || !validSelection}
              onAction={confirm}
              pendingLabel="กำลังอนุมัติ..."
              successLabel="อนุมัติแล้ว"
              errorLabel="บันทึกไม่สำเร็จ ลองใหม่"
              resetKey={review?.review_token ?? action}
            >
              {`ยืนยันที่เลือก (${selectedCount})`}
            </MaggaGlassActionButton>
          ) : (
            <MaggaGlassButton
              tone="danger"
              disabled={!review || !checked || busy}
              onClick={() => void confirm()}
              className="rounded-[10px]"
            >
              {busy ? 'กำลังดำเนินการ…' : 'ยืนยันปฏิเสธ'}
            </MaggaGlassButton>
          )}
        </div>
      </Modal>
    </div>
  );
}
