import React, { useState } from 'react';
import {
  AlertTriangle,
  Copy,
  ExternalLink,
  Mail,
  Plus,
  Trash2,
} from 'lucide-react';
import { ActiveUrls, BrandDealEntity, LabelReferenceData, VaultConstants } from '../types/models';
import { useLukulu } from '../context/LukuluContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { copyTextToClipboard, openExternalUrl, openMailto } from '../utils/browserActions';
import {
  LukuluGlassCard,
  ModalDialog,
  StatusPill,
  VaultQuickAccessStrip,
} from '../components/LukuluUI';

export const RoyaltiesDealsScreen: React.FC = () => {
  const {
    royaltyStatements,
    brandDeals,
    addBrandDeal,
    updateBrandDeal,
    deleteBrandDeal,
    setRoute,
    notify,
  } = useLukulu();
  const { setGmailPrefill } = useWorkspace();

  const [addDealOpen, setAddDealOpen] = useState(false);
  const [brand, setBrand] = useState('');
  const [desc, setDesc] = useState('');
  const [status, setStatus] = useState('Brief received');
  const [actionNote, setActionNote] = useState('');
  const [atRisk, setAtRisk] = useState(false);

  const cycleDealResolved = async (deal: BrandDealEntity) => {
    const nextStatus = deal.status === 'Delivered' ? 'In progress' : 'Delivered';
    await updateBrandDeal({
      ...deal,
      status: nextStatus,
      atRisk: nextStatus === 'Delivered' ? false : deal.atRisk,
      actionNote: nextStatus === 'Delivered' ? 'Resolved / delivered' : deal.actionNote,
    });
    notify(`${deal.brand} marked ${nextStatus}.`, 'success');
  };

  const handleAddDeal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!brand.trim()) return;
    await addBrandDeal({
      brand: brand.trim(),
      description: desc.trim(),
      status,
      actionNote: actionNote.trim(),
      atRisk,
    });
    setBrand('');
    setDesc('');
    setActionNote('');
    setAtRisk(false);
    setAddDealOpen(false);
  };

  return (
    <div className="space-y-4">
      <VaultQuickAccessStrip
        title="Royalties & Payments Vault"
        subtitle="Quick launch PRO portals & Stripe Billing"
        categories={[VaultConstants.CAT_RIGHTS_ROYALTIES, VaultConstants.CAT_OTHER_SERVICES]}
      />

      {/* Royalties & Revenue */}
      <LukuluGlassCard hero borderAccent="border-[#b38b42]/40">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="font-display text-lg font-bold text-[#f4eae0]">ROYALTIES & REVENUE</h1>
            <p className="text-[10px] text-[#cbb8a4]">Content Connect Africa & Telecom CRBT aggregation</p>
          </div>
          <StatusPill text="R1,000 THRESHOLD" tone="gold" />
        </div>

        <div className="mt-3 flex items-start gap-2 rounded-xl border border-[#b38b42]/40 bg-[#b38b42]/10 p-3 text-xs text-[#b38b42]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Current reported payouts sit below the <strong>R1,000 minimum threshold</strong>. Bundle MTN Zambia, MTN Uganda, and Telkom/Vodacom CRBT statements before invoicing.
          </span>
        </div>

        <div className="mt-3 space-y-2">
          {royaltyStatements.map((st) => (
            <div key={st.id} className="rounded-xl border border-[#2e221b] bg-[#211813] p-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-[#f4eae0]">{st.carrier}</div>
                  <div className="text-[10px] text-[#cbb8a4]">{st.period} • {st.note}</div>
                </div>
                <div className="text-right">
                  <div className="font-display text-sm font-extrabold text-[#b38b42]">{st.amountLabel}</div>
                  <div className="text-[10px] text-[#e8863c]">{st.progressPct}%</div>
                </div>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#2e221b]">
                <div style={{ width: `${st.progressPct}%` }} className="h-full rounded-full bg-[#b38b42]" />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setGmailPrefill({
                to: 'sakhile@contentca.co.za',
                subject: 'Invoice - MTN Zambia Royalties R0.01 (Mar-Aug 2025)',
                body: LabelReferenceData.royaltyInvoiceTemplate,
              });
              setRoute('GoogleWorkspace');
            }}
            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#e8863c] px-3 py-2 text-xs font-bold text-[#120d0a] cursor-pointer"
          >
            <Mail className="h-3.5 w-3.5" /> Send via Gmail
          </button>
          <button
            type="button"
            onClick={() =>
              openMailto(
                'sakhile@contentca.co.za',
                'Invoice - MTN Zambia Royalties R0.01 (Mar-Aug 2025)',
                LabelReferenceData.royaltyInvoiceTemplate
              )
            }
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#463327] bg-[#211813] px-3 py-2 text-xs font-semibold text-[#b38b42] cursor-pointer"
          >
            <Mail className="h-3.5 w-3.5" /> Mail App
          </button>
          <button
            type="button"
            onClick={async () => {
              await copyTextToClipboard(LabelReferenceData.royaltyInvoiceTemplate);
              notify('Invoice template copied.', 'success');
            }}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#463327] bg-[#211813] px-3 py-2 text-xs font-semibold text-[#f4eae0] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" /> Copy Invoice
          </button>
        </div>
      </LukuluGlassCard>

      {/* Expand Brand Deals */}
      <LukuluGlassCard>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-bold text-[#f4eae0]">EXPAND BRAND DEALS ({brandDeals.length})</h2>
            <p className="text-[10px] text-[#cbb8a4]">Tap any deal card to toggle Delivered / In progress</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => openExternalUrl(ActiveUrls.DRIVE_WORKSPACE)}
              className="inline-flex items-center gap-1 rounded-xl border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[10px] font-semibold text-[#e8863c] cursor-pointer"
            >
              <ExternalLink className="h-3 w-3" /> Drive 10 - Expand
            </button>
            <button
              type="button"
              onClick={() => openMailto('warren@expand.co.za', 'Expand Delivery Update - Lukulu Recordings', 'Hi Warren,\n\nSharing the permanent Google Drive link for the Expand assets.')}
              className="inline-flex items-center gap-1 rounded-xl border border-[#463327] bg-[#211813] px-2.5 py-1.5 text-[10px] font-semibold text-[#f4eae0] cursor-pointer"
            >
              <Mail className="h-3 w-3" /> Warren
            </button>
            <button
              type="button"
              onClick={() => setAddDealOpen(true)}
              className="inline-flex items-center gap-1 rounded-xl bg-[#e8863c] px-2.5 py-1.5 text-[10px] font-bold text-black cursor-pointer"
            >
              <Plus className="h-3 w-3" /> Add Deal
            </button>
          </div>
        </div>

        <div className="mt-3 space-y-2">
          {brandDeals.map((d) => (
            <div
              key={d.id}
              className={`flex items-center justify-between gap-2 rounded-xl border p-3 ${
                d.atRisk ? 'border-[#FF6B5A]/50 bg-[#1A1211]' : 'border-[#2e221b] bg-[#211813]'
              }`}
            >
              <button
                type="button"
                onClick={() => cycleDealResolved(d)}
                className="min-w-0 flex-1 text-left cursor-pointer"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-sm font-bold text-[#f4eae0]">{d.brand}</span>
                  <StatusPill
                    text={d.status}
                    tone={d.atRisk ? 'coral' : d.status === 'Delivered' ? 'green' : 'gold'}
                  />
                </div>
                <div className="mt-1 text-xs text-[#cbb8a4]">{d.description}</div>
                {d.actionNote && <div className="mt-0.5 text-[10px] text-[#b38b42]">{d.actionNote}</div>}
              </button>
              <button
                type="button"
                onClick={() => deleteBrandDeal(d.id)}
                className="shrink-0 rounded-lg border border-[#2e221b] bg-[#18120e] p-1.5 text-[#FF6B5A] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      </LukuluGlassCard>

      <ModalDialog open={addDealOpen} onClose={() => setAddDealOpen(false)} title="Add Brand Deal">
        <form onSubmit={handleAddDeal} className="space-y-3">
          <input value={brand} onChange={(e) => setBrand(e.target.value)} placeholder="Brand name *" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" required />
          <input value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="Deliverables description" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" />
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]">
            <option>Brief received</option>
            <option>In progress</option>
            <option>EXPIRED WeTransfer</option>
            <option>Delivered</option>
          </select>
          <input value={actionNote} onChange={(e) => setActionNote(e.target.value)} placeholder="Action note" className="w-full rounded-xl border border-[#2e221b] bg-[#120d0a] px-3 py-2 text-xs text-[#f4eae0]" />
          <label className="flex items-center gap-2 text-xs text-[#cbb8a4]">
            <input type="checkbox" checked={atRisk} onChange={(e) => setAtRisk(e.target.checked)} className="accent-[#FF6B5A]" />
            Flag as At Risk
          </label>
          <button type="submit" className="w-full rounded-xl bg-[#e8863c] py-2 text-xs font-bold text-black cursor-pointer">Save Brand Deal</button>
        </form>
      </ModalDialog>
    </div>
  );
};
