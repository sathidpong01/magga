'use client';

import type { ReactNode } from 'react';
import { Alert } from '@/app/components/ui/primitives';
import {
  approvalSelectionIsValid,
  fullApprovalSelection,
  selectedItemCount,
  type ApprovalSelection,
  type DraftKind,
} from '@/lib/mcp/approval-selection';
import { readSocialLinks, socialLinkDetails } from '@/lib/social-link-details';
import SocialLinkLabel from './SocialLinkLabel';

const fieldLabels: Record<string, string> = {
  title: 'ชื่อเรื่อง',
  author_id: 'ผู้แต่ง',
  category_id: 'หมวดหมู่',
  category_name: 'หมวดหมู่',
  profile_url: 'ลิงก์หลัก',
};

function toggle(values: string[] | undefined, value: string, checked: boolean) {
  const current = values ?? [];
  return checked ? [...new Set([...current, value])] : current.filter(item => item !== value);
}

function Item({
  checked,
  disabled = false,
  title,
  detail,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  title: ReactNode;
  detail?: ReactNode;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3 border-b border-white/[0.08] py-2.5 last:border-b-0 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-75">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={event => onChange(event.target.checked)}
        className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-white/20 bg-[#17181c] accent-[#d97706] disabled:cursor-not-allowed"
      />
      <div className="min-w-0 flex-1">
        <div className="font-bold text-[#f4f4f5] [overflow-wrap:anywhere]">{title}</div>
        {detail && (
          <div className="text-sm text-[#a1a1aa] [overflow-wrap:anywhere]">{detail}</div>
        )}
      </div>
    </label>
  );
}

export default function ApprovalSelector({
  kind,
  proposal,
  selection,
  onChange,
}: {
  kind: DraftKind;
  proposal: Record<string, unknown>;
  selection: ApprovalSelection;
  onChange: (selection: ApprovalSelection) => void;
}) {
  const all = fullApprovalSelection(kind, proposal);
  const selected = selectedItemCount(selection);
  const total = selectedItemCount(all);
  const links = readSocialLinks(proposal.social_links).map(socialLinkDetails);
  const valid = approvalSelectionIsValid(kind, selection);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-4">
        <div>
          <p className="font-bold text-[#f4f4f5]">เลือกข้อมูลที่จะอนุมัติ</p>
          <p className="text-sm text-[#a1a1aa]">
            เลือกแล้ว {selected} จาก {total} รายการ
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onChange(all)}
            className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#f59e0b] transition hover:bg-[#d97706]/15"
          >
            เลือกทั้งหมด
          </button>
          <button
            type="button"
            onClick={() =>
              onChange(kind === 'manga_author' ? { fields: ['author'], social_link_urls: [] } : {})
            }
            className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#a1a1aa] transition hover:bg-white/[0.06] hover:text-[#f4f4f5]"
          >
            ล้าง
          </button>
        </div>
      </div>

      <div className="flex flex-col">
        {kind === 'manga_author' && (
          <Item
            checked
            disabled
            title={`สร้างผู้แต่ง ${String(proposal.name ?? '')} และผูกกับเรื่อง`}
            detail="เป็นส่วนหลักที่แยกออกจากการสร้างผู้แต่งไม่ได้"
            onChange={() => {}}
          />
        )}
        {kind === 'manga_tags' &&
          (all.tag_names ?? []).map(name => (
            <Item
              key={name.toLowerCase()}
              checked={selection.tag_names?.includes(name) ?? false}
              title={name}
              detail="เพิ่มแท็กนี้ โดยเก็บแท็กเดิม"
              onChange={checked =>
                onChange({ ...selection, tag_names: toggle(selection.tag_names, name, checked) })
              }
            />
          ))}
        {kind === 'manga_metadata' &&
          (all.fields ?? []).map(field => (
            <Item
              key={field}
              checked={selection.fields?.includes(field) ?? false}
              title={fieldLabels[field] ?? field}
              detail={String(proposal[field] ?? '')}
              onChange={checked =>
                onChange({
                  ...selection,
                  fields: toggle(selection.fields, field, checked) as ApprovalSelection['fields'],
                })
              }
            />
          ))}
        {kind === 'author_links' && Object.hasOwn(proposal, 'profile_url') && (
          <Item
            checked={selection.fields?.includes('profile_url') ?? false}
            title="ลิงก์หลัก"
            detail={String(proposal.profile_url ?? '')}
            onChange={checked =>
              onChange({
                ...selection,
                fields: toggle(
                  selection.fields,
                  'profile_url',
                  checked
                ) as ApprovalSelection['fields'],
              })
            }
          />
        )}
        {(kind === 'author_links' || kind === 'manga_author') &&
          links.map(link => (
            <Item
              key={link.url}
              checked={selection.social_link_urls?.includes(link.url) ?? false}
              title={<SocialLinkLabel link={link} />}
              detail={
                kind === 'manga_author' ? 'เพิ่มให้ผู้แต่งใหม่' : 'เพิ่มหรือแก้ไขช่องทางนี้'
              }
              onChange={checked =>
                onChange({
                  ...selection,
                  social_link_urls: toggle(selection.social_link_urls, link.url, checked),
                })
              }
            />
          ))}
      </div>

      {!valid && (
        <Alert severity="warning" className="mt-3">
          เลือกอย่างน้อย 1 รายการเพื่ออนุมัติ
        </Alert>
      )}
    </div>
  );
}
