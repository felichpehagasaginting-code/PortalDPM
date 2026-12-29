'use client';

import { useState } from 'react';
import { DocumentUrlField } from '@/components/admin/DocumentUrlField';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useToast } from '@/components/ui/Toast';
import { adminFetch } from '@/lib/admin-fetch';
import { buildDimCsv, buildDimMarkdown } from '@/lib/dim-export';
import { BILL_STAGE_LABELS, getDaysRemaining, isConsultationOpen } from '@/lib/constants';
import type { Bill, Consultation, Regulation } from '@/types/database';

function triggerTextDownload(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminLegislasiClient({
  initialBills,
  consultations,
  regulations,
}: {
  initialBills: Bill[];
  consultations: Consultation[];
  regulations: Pick<Regulation, 'id' | 'doc_number' | 'title'>[];
}) {
  const { showToast } = useToast();
  const [bills, setBills] = useState(initialBills);
  const [newTitle, setNewTitle] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newStage, setNewStage] = useState<number>(1);
  const [creating, setCreating] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingDeleteBill, setPendingDeleteBill] = useState<Bill | null>(null);
  const [docLinks, setDocLinks] = useState<Record<string, { academic: string; draft: string }>>(
    () =>
      Object.fromEntries(
        initialBills.map((b) => [
          b.id,
          { academic: b.academic_paper_url ?? '', draft: b.draft_url ?? '' },
        ]),
      ),
  );

  async function handleCreateBill(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    try {
      const fd = new FormData();
      fd.set('title', newTitle);
      fd.set('summary', newSummary);
      fd.set('stage', String(newStage));
      fd.set('sortOrder', String(bills.length + 1));

      const res = await adminFetch<{ item?: Bill; error?: string }>('/api/admin/bills', {
        method: 'POST',
        body: fd,
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal menambahkan RUU');
        return;
      }
      setBills((prev) => [...prev, res.data!.item!]);
      setDocLinks((prev) => ({
        ...prev,
        [res.data!.item!.id]: {
          academic: res.data!.item!.academic_paper_url ?? '',
          draft: res.data!.item!.draft_url ?? '',
        },
      }));
      setNewTitle('');
      setNewSummary('');
      showToast('RUU PROLEGMAS ditambahkan');
    } finally {
      setCreating(false);
    }
  }

  async function updateBill(
    id: string,
    updates: {
      stage?: number;
      openSevenDays?: boolean;
      resultingRegulationId?: string | null;
      academicPaperUrl?: string;
      draftUrl?: string;
    },
  ) {
    setBusyId(id);
    try {
      const fd = new FormData();
      fd.set('id', id);
      if (updates.stage) fd.set('stage', String(updates.stage));
      if (updates.openSevenDays) fd.set('openSevenDays', 'true');
      if (updates.resultingRegulationId !== undefined) {
        fd.set('resultingRegulationId', updates.resultingRegulationId ?? '');
      }
      if (updates.academicPaperUrl !== undefined) {
        fd.set('academicPaperUrl', updates.academicPaperUrl.trim());
      }
      if (updates.draftUrl !== undefined) {
        fd.set('draftUrl', updates.draftUrl.trim());
      }

      const res = await adminFetch<{ item?: Bill; error?: string }>('/api/admin/bills', {
        method: 'PATCH',
        body: fd,
      });
      if (!res.ok || !res.data?.item) {
        showToast(res.error ?? 'Gagal memperbarui RUU');
        return;
      }
      setBills((prev) => prev.map((b) => (b.id === id ? res.data!.item! : b)));
      showToast('Status RUU diperbarui');
    } finally {
      setBusyId(null);
    }
  }

  async function confirmDeleteBill() {
    if (!pendingDeleteBill) return;
    const id = pendingDeleteBill.id;
    setBusyId(id);
    try {
      const res = await adminFetch<{ ok?: boolean; error?: string }>(
        `/api/admin/bills?id=${encodeURIComponent(id)}`,
        { method: 'DELETE' },
      );
      if (!res.ok) {
        showToast(res.error ?? 'Gagal menghapus RUU');
        return;
      }
      setBills((prev) => prev.filter((b) => b.id !== id));
      showToast('RUU dihapus');
    } finally {
      setBusyId(null);
      setPendingDeleteBill(null);
    }
  }

  return (
    <div className="space-y-12">
      <ConfirmDialog
        open={Boolean(pendingDeleteBill)}
        title="Hapus RUU PROLEGMAS?"
        description={`RUU "${pendingDeleteBill?.title ?? ''}" beserta keterkaitan uji publiknya akan dihapus permanen.`}
        busy={Boolean(pendingDeleteBill && busyId === pendingDeleteBill.id)}
        onConfirm={confirmDeleteBill}
        onCancel={() => setPendingDeleteBill(null)}
      />
      <section className="grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleCreateBill} className="card-flat space-y-4 p-6 lg:col-span-4">
          <h2 className="disp text-[1.4rem]">Tambah RUU baru</h2>
          <div>
            <label htmlFor="bill-title" className="mb-1.5 block text-[0.9rem] font-medium">
              Judul RUU
            </label>
            <input
              id="bill-title"
              required
              className="field-input"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="bill-summary" className="mb-1.5 block text-[0.9rem] font-medium">
              Ringkasan
            </label>
            <textarea
              id="bill-summary"
              className="field-textarea"
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="bill-stage" className="mb-1.5 block text-[0.9rem] font-medium">
              Tahap awal
            </label>
            <select
              id="bill-stage"
              className="field-select"
              value={newStage}
              onChange={(e) => setNewStage(Number(e.target.value))}
            >
              {([1, 2, 3, 4, 5] as const).map((st) => (
                <option key={st} value={st}>
                  {st}. {BILL_STAGE_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" disabled={creating} className="btn btn-p w-full">
            {creating ? 'Menyimpan...' : 'Tambah RUU'}
          </button>
        </form>

        <div className="space-y-4 lg:col-span-8">
          <h2 className="disp text-[1.4rem]">Daftar RUU PROLEGMAS ({bills.length})</h2>
          {bills.map((bill) => {
            const open = isConsultationOpen(bill.stage, bill.consult_start, bill.consult_end);
            const days = getDaysRemaining(bill.consult_end);
            return (
              <article key={bill.id} className="card-flat p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[0.85rem] font-semibold text-[var(--redam)]">
                    Tahap {bill.stage} — {BILL_STAGE_LABELS[bill.stage]}
                  </span>
                  {open && (
                    <span className="rounded-[6px] bg-[var(--buah)] px-3 py-1 text-[0.82rem] font-semibold text-[var(--tinta)]">
                      Uji publik aktif ({days} hari tersisa)
                    </span>
                  )}
                </div>

                <h3 className="disp mt-2 text-[1.35rem]">{bill.title}</h3>
                {bill.summary && <p className="mt-1 text-[0.92rem] text-[var(--redam)]">{bill.summary}</p>}

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <select
                    aria-label={`Ubah tahap ${bill.title}`}
                    disabled={busyId === bill.id}
                    className="field-select w-auto"
                    value={bill.stage}
                    onChange={(e) => updateBill(bill.id, { stage: Number(e.target.value) })}
                  >
                    {([1, 2, 3, 4, 5] as const).map((st) => (
                      <option key={st} value={st}>
                        Tahap {st}: {BILL_STAGE_LABELS[st]}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    disabled={busyId === bill.id}
                    className="btn btn-a"
                    onClick={() => updateBill(bill.id, { openSevenDays: true })}
                  >
                    {busyId === bill.id ? 'Menyimpan...' : 'Buka uji publik 7 hari'}
                  </button>

                  <button
                    type="button"
                    disabled={busyId === bill.id}
                    className="btn btn-s"
                    onClick={() => setPendingDeleteBill(bill)}
                  >
                    Hapus
                  </button>
                </div>

                {/* Silsilah ke Regulasi JDIH (#8) */}
                <div className="mt-4 border-t border-[var(--garis)] pt-4">
                  <label className="mb-1 block text-[0.82rem] font-medium text-[var(--redam)]">
                    Tautkan peraturan final di JDIH (bila sudah disahkan)
                  </label>
                  <select
                    aria-label={`Tautan JDIH untuk ${bill.title}`}
                    className="field-select"
                    value={bill.resulting_regulation_id ?? ''}
                    onChange={(e) =>
                      updateBill(bill.id, {
                        resultingRegulationId: e.target.value || null,
                      })
                    }
                  >
                    <option value="">Belum ditautkan ke regulasi JDIH</option>
                    {regulations.map((reg) => (
                      <option key={reg.id} value={reg.id}>
                        {reg.doc_number} — {reg.title}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Ekspor DIM (#6) */}
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    className="btn btn-s"
                    onClick={() => {
                      const billCons = consultations.filter((c) => c.bill_id === bill.id);
                      triggerTextDownload(
                        `DIM-${bill.slug}.md`,
                        buildDimMarkdown(bill.title, billCons),
                        'text/markdown;charset=utf-8',
                      );
                      showToast('DIM Markdown diunduh');
                    }}
                  >
                    Unduh DIM (Markdown)
                  </button>
                  <button
                    type="button"
                    className="btn btn-s"
                    onClick={() => {
                      const billCons = consultations.filter((c) => c.bill_id === bill.id);
                      triggerTextDownload(
                        `DIM-${bill.slug}.csv`,
                        buildDimCsv(bill.title, billCons),
                        'text/csv;charset=utf-8',
                      );
                      showToast('DIM CSV diunduh');
                    }}
                  >
                    Unduh DIM (CSV)
                  </button>
                </div>

                <div className="mt-4 grid gap-3 border-t border-[var(--garis)] pt-4 sm:grid-cols-2">
                  <DocumentUrlField
                    id={`bill-na-${bill.id}`}
                    label="Tautan Naskah Akademik (https://)"
                    value={docLinks[bill.id]?.academic ?? ''}
                    onChange={(val) =>
                      setDocLinks((prev) => ({
                        ...prev,
                        [bill.id]: {
                          academic: val,
                          draft: prev[bill.id]?.draft ?? '',
                        },
                      }))
                    }
                    helperText=""
                  />
                  <DocumentUrlField
                    id={`bill-draft-${bill.id}`}
                    label="Tautan Draf RUU (https://)"
                    value={docLinks[bill.id]?.draft ?? ''}
                    onChange={(val) =>
                      setDocLinks((prev) => ({
                        ...prev,
                        [bill.id]: {
                          academic: prev[bill.id]?.academic ?? '',
                          draft: val,
                        },
                      }))
                    }
                    helperText=""
                  />
                  <div className="sm:col-span-2">
                    <button
                      type="button"
                      disabled={busyId === bill.id}
                      className="btn btn-s"
                      onClick={() =>
                        updateBill(bill.id, {
                          academicPaperUrl: docLinks[bill.id]?.academic ?? '',
                          draftUrl: docLinks[bill.id]?.draft ?? '',
                        })
                      }
                    >
                      {busyId === bill.id ? 'Menyimpan...' : 'Simpan tautan dokumen'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Masukan Pasal dari Mahasiswa */}
      <section className="border-t border-[var(--tinta)] pt-10">
        <h2 className="disp mb-4 text-[1.45rem]">
          Masukan uji publik masuk ({consultations.length})
        </h2>
        {consultations.length === 0 ? (
          <p className="text-[var(--redam)]">Belum ada masukan pasal dari mahasiswa.</p>
        ) : (
          <ul className="list-none border-t border-[var(--garis)] p-0">
            {consultations.map((c) => {
              const b = bills.find((item) => item.id === c.bill_id);
              return (
                <li key={c.id} className="list-row py-4">
                  <div className="flex flex-wrap justify-between gap-2 text-[0.85rem] text-[var(--redam)]">
                    <span>
                      {b?.title ?? 'RUU'} — {c.article_ref} — {c.prodi}
                    </span>
                    <span className="tabular">{c.created_at.slice(0, 16).replace('T', ' ')}</span>
                  </div>
                  <p className="mt-1.5 max-w-[70ch]">{c.feedback}</p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
