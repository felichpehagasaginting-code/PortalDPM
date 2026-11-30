'use client';

import { useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import type { EventCategory, EventItem, SelegtifStatus } from '@/types/database';

interface SelegtifParticipantRow {
  id: string;
  fullName: string;
  prodi: string;
  angkatan: string;
  motivation: string;
  status: SelegtifStatus;
  created_at: string;
}

export function AdminAgendaClient({
  initialEvents,
  initialParticipants,
}: {
  initialEvents: EventItem[];
  initialParticipants: SelegtifParticipantRow[];
}) {
  const { showToast } = useToast();
  const [events, setEvents] = useState(initialEvents);
  const [participants, setParticipants] = useState(initialParticipants);

  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('paripurna');
  const [eventDate, setEventDate] = useState('');
  const [timeLabel, setTimeLabel] = useState('19.30 WIB');
  const [location, setLocation] = useState('Ruang Sidang Gedung Kemahasiswaan');
  const [practicumFriendly, setPracticumFriendly] = useState(true);
  const [description, setDescription] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleCreateEvent(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/admin/agenda', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title,
          category,
          eventDate,
          timeLabel,
          location,
          isPracticumFriendly: practicumFriendly,
          description,
        }),
      });
      const data = (await res.json()) as { item?: EventItem; error?: string };
      if (!res.ok || !data.item) {
        showToast(data.error ?? 'Gagal menambah agenda');
        return;
      }
      setEvents((prev) => [...prev, data.item!].sort((a, b) => a.event_date.localeCompare(b.event_date)));
      setTitle('');
      setDescription('');
      showToast('Agenda ditambahkan');
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvent(id: string) {
    const res = await fetch(`/api/admin/agenda?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok) {
      showToast('Gagal menghapus agenda');
      return;
    }
    setEvents((prev) => prev.filter((ev) => ev.id !== id));
    showToast('Agenda dihapus');
  }

  async function updateParticipantStatus(id: string, status: SelegtifStatus) {
    const res = await fetch('/api/admin/agenda', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (!res.ok) {
      showToast('Gagal mengubah status peserta');
      return;
    }
    setParticipants((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
    showToast('Status peserta SELEGTIF diperbarui');
  }

  return (
    <div className="space-y-14">
      <section className="grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleCreateEvent} className="card-flat space-y-4 p-6 lg:col-span-5">
          <h2 className="disp text-[1.4rem]">Tambah agenda baru</h2>

          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Kategori</label>
            <select
              className="field-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as EventCategory)}
            >
              <option value="paripurna">Sidang Paripurna</option>
              <option value="rkd">Rapat Kerja Daerah (RKD)</option>
              <option value="ormawa">Kegiatan Ormawa</option>
              <option value="kaderisasi">Kaderisasi SELEGTIF</option>
              <option value="lainnya">Lainnya</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Nama agenda</label>
            <input
              required
              className="field-input"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-[0.88rem] font-medium">Tanggal</label>
              <input
                type="date"
                required
                className="field-input"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
              />
            </div>
            <div>
              <label className="mb-1 block text-[0.88rem] font-medium">Waktu</label>
              <input
                required
                className="field-input"
                value={timeLabel}
                onChange={(e) => setTimeLabel(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Lokasi</label>
            <input
              required
              className="field-input"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          </div>

          <div>
            <label className="mb-1 block text-[0.88rem] font-medium">Catatan (opsional)</label>
            <textarea
              className="field-textarea min-h-[84px]"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2">
            <input
              type="checkbox"
              checked={practicumFriendly}
              onChange={(e) => setPracticumFriendly(e.target.checked)}
            />
            <span>Jadwal ramah praktikum (Jumat malam / Sabtu sore)</span>
          </label>

          <button type="submit" disabled={saving} className="btn btn-p w-full">
            {saving ? 'Menyimpan...' : 'Simpan agenda'}
          </button>
        </form>

        <div className="space-y-3 lg:col-span-7">
          <h2 className="disp text-[1.4rem]">Agenda terjadwal ({events.length})</h2>
          {events.map((ev) => (
            <div key={ev.id} className="card-flat flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="tabular text-[0.82rem] text-[var(--redam)]">
                  {ev.event_date} — {ev.time_label} — {ev.location}
                </p>
                <p className="font-semibold">{ev.title}</p>
              </div>
              <button
                type="button"
                className="btn btn-s"
                onClick={() => deleteEvent(ev.id)}
              >
                Hapus
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-[var(--tinta)] pt-10">
        <h2 className="disp text-[1.45rem]">
          Peserta SELEGTIF CWE ({participants.length} pendaftar)
        </h2>
        <div className="mt-5 space-y-3">
          {participants.length === 0 ? (
            <p className="text-[var(--redam)]">Belum ada pendaftar SELEGTIF CWE.</p>
          ) : (
            participants.map((p) => (
              <div key={p.id} className="card-flat flex flex-wrap items-center justify-between gap-4 p-4">
                <div>
                  <p className="font-semibold">
                    {p.fullName} ({p.prodi}, Angkatan {p.angkatan})
                  </p>
                  <p className="mt-1 max-w-[65ch] text-[0.9rem] text-[var(--redam)]">
                    {p.motivation}
                  </p>
                </div>
                <select
                  aria-label={`Status kelulusan ${p.fullName}`}
                  className="field-select w-auto"
                  value={p.status}
                  onChange={(e) => updateParticipantStatus(p.id, e.target.value as SelegtifStatus)}
                >
                  <option value="terdaftar">Terdaftar</option>
                  <option value="lulus">Lulus</option>
                  <option value="tidak_lulus">Tidak lulus</option>
                </select>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
