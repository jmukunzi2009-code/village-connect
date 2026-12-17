'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import {
  BadgePercent, ImagePlus, LoaderCircle, Megaphone, Plus, Sparkles, Tag, Trash2, Wrench, X,
} from 'lucide-react';

const kindMeta = {
  product: { label: 'Product', icon: Tag },
  service: { label: 'Service', icon: Wrench },
};

function timeAgo(value) {
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 1000));
  if (seconds < 3600) return 'Just now';
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  return new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function AdvertisePanel({ departmentId, canPost, departmentName }) {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [removingId, setRemovingId] = useState('');
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [kind, setKind] = useState('product');
  const [priceLabel, setPriceLabel] = useState('');
  const imageInput = useRef(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await fetch(`/api/promotions?departmentId=${encodeURIComponent(departmentId)}`, { cache: 'no-store' });
        const payload = await response.json();
        if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not load advertisements.');
        if (active) setPromotions(payload.data);
      } catch (reason) {
        if (active) setError(reason.message || 'Could not load advertisements.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => { active = false; };
  }, [departmentId]);

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  function chooseImage(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/gif', 'image/webp'].includes(file.type) || file.size > 10 * 1024 * 1024) {
      setError('Choose a JPG, PNG, GIF, or WebP image up to 10 MB.');
      return;
    }
    setError('');
    setImage(file);
    setPreview(URL.createObjectURL(file));
  }

  function resetForm() {
    setTitle('');
    setDescription('');
    setKind('product');
    setPriceLabel('');
    setImage(null);
    setPreview('');
    setFormOpen(false);
  }

  async function publish(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('departmentId', departmentId);
      formData.append('title', title.trim());
      formData.append('description', description.trim());
      formData.append('kind', kind);
      formData.append('priceLabel', priceLabel.trim());
      if (image) formData.append('image', image);

      const response = await fetch('/api/promotions', { method: 'POST', body: formData });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not publish this advertisement.');
      setPromotions((current) => [payload.data, ...current]);
      resetForm();
    } catch (reason) {
      setError(reason.message || 'Could not publish this advertisement.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(promotion) {
    if (removingId) return;
    setRemovingId(promotion.id);
    setError('');
    try {
      const response = await fetch(`/api/promotions/${promotion.id}`, { method: 'DELETE' });
      const payload = await response.json();
      if (!response.ok || !payload.success) throw new Error(payload.error || 'Could not remove this advertisement.');
      setPromotions((current) => current.filter((item) => item.id !== promotion.id));
    } catch (reason) {
      setError(reason.message || 'Could not remove this advertisement.');
    } finally {
      setRemovingId('');
    }
  }

  return (
    <section className="mb-8 overflow-hidden rounded-3xl border border-[#e5ebe4] bg-white dark:border-[#27332c] dark:bg-[#151d19]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#edf0ed] p-5 dark:border-[#212b26] sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#fff3e7] text-[#d47c2e] dark:bg-[#f49c46]/15">
            <Megaphone size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#bd873b]">Department advertising</p>
            <h2 className="mt-1 text-lg font-semibold text-[#20372a] dark:text-[#e8efea] sm:text-xl">What {departmentName} is offering</h2>
            <p className="mt-1 text-sm text-[#77827a] dark:text-[#a9b8b0]">Advertisements appear on the landing page noticeboard and move across the village in real time.</p>
          </div>
        </div>
        {canPost && (
          <button
            type="button"
            onClick={() => setFormOpen((open) => !open)}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#498160] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#3a6b4e] hover:shadow-md dark:bg-[#3a7a55] dark:hover:bg-[#458c63]"
          >
            {formOpen ? <X size={16} /> : <Plus size={16} />} {formOpen ? 'Close' : 'Advertise something'}
          </button>
        )}
      </div>

      {error && <p role="alert" className="mx-5 mt-4 rounded-xl bg-[#fff0e8] px-4 py-3 text-sm text-[#a94f2f] dark:bg-[#c7513c]/15 dark:text-[#e8a888] sm:mx-6">{error}</p>}

      {formOpen && canPost && (
        <form onSubmit={publish} className="animate-fade-in border-b border-[#edf0ed] bg-[#fbfcfa] p-5 dark:border-[#212b26] dark:bg-[#111815] sm:p-6">
          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_260px]">
            <div className="space-y-4">
              <label className="block text-sm font-medium text-[#4c5a50] dark:text-[#c3cfc8]">
                Title
                <input
                  required
                  maxLength={180}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  placeholder="e.g. Fresh bread from the bakery club"
                  className="mt-1.5 w-full rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm text-[#354139] outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10 dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#dfe8e1]"
                />
              </label>
              <label className="block text-sm font-medium text-[#4c5a50] dark:text-[#c3cfc8]">
                Description
                <textarea
                  required
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Tell the village what makes this special and when to find it."
                  className="mt-1.5 w-full resize-y rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm leading-6 text-[#354139] outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10 dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#dfe8e1]"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium text-[#4c5a50] dark:text-[#c3cfc8]">
                  Type
                  <select
                    value={kind}
                    onChange={(event) => setKind(event.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm text-[#354139] outline-none focus:border-[#498160] dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#dfe8e1]"
                  >
                    <option value="product">Product</option>
                    <option value="service">Service</option>
                  </select>
                </label>
                <label className="block text-sm font-medium text-[#4c5a50] dark:text-[#c3cfc8]">
                  Price or timing
                  <input
                    maxLength={100}
                    value={priceLabel}
                    onChange={(event) => setPriceLabel(event.target.value)}
                    placeholder="e.g. 1,000 RWF · Sat 10am"
                    className="mt-1.5 w-full rounded-xl border border-[#e1e8e0] bg-white px-3.5 py-3 text-sm text-[#354139] outline-none transition focus:border-[#498160] focus:ring-2 focus:ring-[#498160]/10 dark:border-[#27332c] dark:bg-[#151d19] dark:text-[#dfe8e1]"
                  />
                </label>
              </div>
            </div>

            <div>
              <span className="block text-sm font-medium text-[#4c5a50] dark:text-[#c3cfc8]">Image</span>
              <div className="mt-1.5 overflow-hidden rounded-2xl border border-dashed border-[#d5e0d6] bg-white dark:border-[#27332c] dark:bg-[#151d19]">
                {preview ? (
                  <div className="relative">
                    <Image src={preview} alt="Advertisement preview" width={520} height={340} unoptimized className="h-44 w-full object-cover" />
                    <button type="button" onClick={() => { setImage(null); setPreview(''); }} aria-label="Remove image"
                      className="absolute right-2 top-2 grid h-8 w-8 place-items-center rounded-full bg-black/55 text-white backdrop-blur transition hover:bg-black/75">
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => imageInput.current?.click()}
                    className="flex h-44 w-full flex-col items-center justify-center gap-2 text-[#77827a] transition hover:bg-[#f4f7f3] dark:text-[#8fa096] dark:hover:bg-[#1b241f]">
                    <ImagePlus size={22} />
                    <span className="text-xs font-medium">Add a photo</span>
                  </button>
                )}
              </div>
              <input ref={imageInput} type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={chooseImage} className="sr-only" />
              <button
                type="submit"
                disabled={busy}
                className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#173c2b] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:-translate-y-0.5 hover:bg-[#245139] disabled:opacity-60 dark:bg-[#3a7a55] dark:hover:bg-[#458c63]"
              >
                {busy ? <LoaderCircle size={17} className="animate-spin" /> : <Sparkles size={17} />}
                {busy ? 'Publishing…' : 'Publish advertisement'}
              </button>
            </div>
          </div>
        </form>
      )}

      <div className="p-5 sm:p-6">
        {loading ? (
          <p role="status" className="flex items-center gap-2 text-sm text-[#77827a] dark:text-[#8fa096]"><LoaderCircle size={16} className="animate-spin" /> Loading advertisements…</p>
        ) : promotions.length ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {promotions.map((promotion) => {
              const meta = kindMeta[promotion.kind] || kindMeta.product;
              const KindIcon = meta.icon;
              return (
                <article key={promotion.id} className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#e8ece4] bg-[#fbfcf9] transition hover:-translate-y-1 hover:shadow-[0_18px_40px_rgba(28,66,42,0.12)] dark:border-[#27332c] dark:bg-[#111815] dark:hover:shadow-none">
                  {promotion.image_url ? (
                    <div className="relative h-40 w-full overflow-hidden">
                      <Image src={promotion.image_url} alt={promotion.title} width={480} height={300} unoptimized className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                      <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-white backdrop-blur">
                        <KindIcon size={11} /> {meta.label}
                      </span>
                    </div>
                  ) : (
                    <div className="flex h-40 w-full items-center justify-center bg-gradient-to-br from-[#498160] to-[#25a66a] text-white">
                      <KindIcon size={30} />
                    </div>
                  )}
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-base font-semibold text-[#26372c] dark:text-[#eaf1ec]">{promotion.title}</p>
                      {promotion.can_manage && (
                        <button type="button" onClick={() => remove(promotion)} disabled={removingId === promotion.id}
                          aria-label={`Remove ${promotion.title}`}
                          className="shrink-0 rounded-lg p-1.5 text-[#a94f2f] transition hover:bg-[#fff0e8] disabled:opacity-50 dark:hover:bg-[#c7513c]/15">
                          {removingId === promotion.id ? <LoaderCircle size={15} className="animate-spin" /> : <Trash2 size={15} />}
                        </button>
                      )}
                    </div>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-6 text-[#68746b] dark:text-[#a9b8b0]">{promotion.description}</p>
                    <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#edf0ed] pt-3 dark:border-[#27332c]">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-[#77827a] dark:text-[#93a49a]">
                        <BadgePercent size={12} className="text-[#d47c2e]" /> {promotion.price_label || meta.label}
                      </span>
                      <span className="text-[11px] text-[#8a948c] dark:text-[#7d8f84]">{timeAgo(promotion.created_at)}</span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[#dce5dd] bg-[#fbfcfa] px-6 py-10 text-center dark:border-[#27332c] dark:bg-[#111815]">
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#fff3e7] text-[#d47c2e] dark:bg-[#f49c46]/15"><Megaphone size={23} /></span>
            <p className="mt-4 font-semibold text-[#354139] dark:text-[#dfe8e1]">No advertisements yet</p>
            <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#8a948c] dark:text-[#8fa096]">
              {canPost ? 'Share what your department is offering — it will appear on the village noticeboard.' : 'When this department advertises something, it will appear here.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
