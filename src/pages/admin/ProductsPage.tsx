import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { Loader2, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatRM } from '../../lib/format';
import { getFallbackProductImage } from '../../config/business';
import { StatusBadge } from '../../components/common/StatusBadge';
import { useToast } from '../../components/common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import type { Product, ProductCategory } from '../../types/database';

export function ProductsPage() {
  const { showToast } = useToast();
  const { isSuperAdmin, user, profile } = useAuth();

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState<ProductCategory>('personal');
  const [description, setDescription] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [dailyPrice, setDailyPrice] = useState('0');
  const [eventPrice, setEventPrice] = useState('0');
  const [stockQty, setStockQty] = useState('1');
  const [isActive, setIsActive] = useState(true);
  const [imageUrl, setImageUrl] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('sort_order', { ascending: true });
    if (error) showToast(error.message, 'error');
    else setProducts((data ?? []) as Product[]);
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const openAdd = () => {
    setEditing(null);
    setName('');
    setSlug('');
    setCategory('personal');
    setDescription('');
    setFeaturesText('');
    setDailyPrice('49');
    setEventPrice('250');
    setStockQty('1');
    setIsActive(true);
    setImageUrl('');
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditing(p);
    setName(p.product_name);
    setSlug(p.slug);
    setCategory(p.category);
    setDescription(p.description);
    setFeaturesText((p.features ?? []).join('\n'));
    setDailyPrice(String(p.daily_price));
    setEventPrice(String(p.event_price));
    setStockQty(String(p.stock_quantity));
    setIsActive(p.is_active);
    setImageUrl(p.image_url ?? '');
    setModalOpen(true);
  };

  const handleImageUpload = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await supabase.storage
        .from('product-images')
        .upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      setImageUrl(data.publicUrl);
      showToast('Image uploaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const generatedSlug =
        slug.trim() ||
        name
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');

      const payload = {
        product_name: name.trim(),
        slug: generatedSlug,
        category,
        description: description.trim(),
        features: featuresText
          .split('\n')
          .map((s) => s.trim())
          .filter(Boolean),
        daily_price: Math.max(0, Number(dailyPrice || 0)),
        event_price: Math.max(0, Number(eventPrice || 0)),
        stock_quantity: Math.max(0, Math.round(Number(stockQty || 1))),
        is_active: isActive,
        image_url: imageUrl.trim() || null,
      };

      if (editing) {
        const { error } = await supabase.from('products').update(payload).eq('id', editing.id);
        if (error) throw error;
        await supabase.from('activity_logs').insert({
          user_id: user?.id ?? null,
          user_email: profile?.email ?? null,
          action: 'product_updated',
          entity_type: 'product',
          entity_id: editing.id,
          description: `Updated product ${payload.product_name} (Daily: ${formatRM(payload.daily_price)}, Event: ${formatRM(payload.event_price)})`,
        });
        showToast('Product updated — public website is now synced!', 'success');
      } else {
        const { error } = await supabase.from('products').insert({
          ...payload,
          sort_order: products.length * 10 + 10,
        });
        if (error) throw error;
        showToast('New product added to live catalogue.', 'success');
      }
      setModalOpen(false);
      void loadProducts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickImageUpload = async (product: Product, file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${product.slug}-${Date.now()}.${ext}`;
      const { error } = await supabase.storage
        .from('product-images')
        .upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      const { error: updErr } = await supabase
        .from('products')
        .update({ image_url: data.publicUrl })
        .eq('id', product.id);
      if (updErr) throw updErr;
      showToast(`${product.product_name} photo updated live!`, 'success');
      void loadProducts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Quick photo upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const toggleActive = async (p: Product) => {
    const { error } = await supabase.from('products').update({ is_active: !p.is_active }).eq('id', p.id);
    if (error) {
      showToast(error.message, 'error');
      return;
    }
    showToast(`${p.product_name} is now ${!p.is_active ? 'Active' : 'Hidden'}.`, 'info');
    void loadProducts();
  };

  const handleDelete = async (p: Product) => {
    if (!isSuperAdmin) return;
    if (!window.confirm(`Delete ${p.product_name}? Products linked to past bookings cannot be deleted.`)) return;
    const { error } = await supabase.from('products').delete().eq('id', p.id);
    if (error) showToast(error.message, 'error');
    else {
      showToast('Product deleted.', 'info');
      void loadProducts();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Product &amp; Pricing Management</h1>
          <p className="text-sm text-slate-400">Any change here updates the public website and booking calculator immediately.</p>
        </div>
        <button
          onClick={openAdd}
          className="btn-primary-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
        >
          <Plus className="h-4 w-4" />
          Add Product
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" />
          Loading products...
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <div key={p.id} className={`flex flex-col overflow-hidden rounded-2xl border bg-[#0d1220] ${p.is_active ? 'border-white/10' : 'border-rose-500/30 opacity-75'}`}>
              <div className="relative h-44 w-full overflow-hidden bg-black">
                <img
                  src={p.image_url || getFallbackProductImage(p.slug, p.category)}
                  alt={p.product_name}
                  className="h-full w-full object-cover"
                />
                <label className="absolute bottom-2.5 right-2.5 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/25 bg-black/75 px-2.5 py-1.5 text-[11px] font-bold text-white backdrop-blur-md hover:bg-rose-600">
                  <Upload className="h-3.5 w-3.5" />
                  Tukar Gambar
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handleQuickImageUpload(p, file);
                    }}
                  />
                </label>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between gap-2">
                  <StatusBadge status={p.category} />
                  <button
                    onClick={() => void toggleActive(p)}
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      p.is_active ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'
                    }`}
                  >
                    {p.is_active ? 'Active' : 'Inactive'}
                  </button>
                </div>
                <h3 className="mt-3 text-lg font-bold text-white">{p.product_name}</h3>
                <p className="mt-1 line-clamp-2 flex-1 text-xs text-slate-400">{p.description}</p>
                <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-white/10 bg-black/30 p-3 text-xs">
                  <div>
                    <div className="text-slate-400">Daily / Add-on</div>
                    <div className="font-bold text-blue-300">{formatRM(p.daily_price)}</div>
                  </div>
                  <div>
                    <div className="text-slate-400">Event Price</div>
                    <div className="font-bold text-rose-300">{formatRM(p.event_price)}</div>
                  </div>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => openEdit(p)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit Product
                  </button>
                  {isSuperAdmin && (
                    <button
                      onClick={() => void handleDelete(p)}
                      className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-rose-300 hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
          <form onSubmit={handleSave} className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-3xl border border-white/15 bg-[#0c101b] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">{editing ? `Edit ${editing.product_name}` : 'Add New Product'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-400">Product Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value as ProductCategory)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white">
                  <option value="personal">Personal Rental</option>
                  <option value="event">Event Rental</option>
                  <option value="addon">Add-On</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Stock Quantity</label>
                <input type="number" min="0" value={stockQty} onChange={(e) => setStockQty(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Daily / Add-On Price (RM)</label>
                <input type="number" min="0" step="0.01" value={dailyPrice} onChange={(e) => setDailyPrice(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-400">Event Price (RM)</label>
                <input type="number" min="0" step="0.01" value={eventPrice} onChange={(e) => setEventPrice(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-400">Description</label>
                <textarea rows={2} value={description} onChange={(e) => setDescription(e.target.value)} className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-400">Included Features (one per line)</label>
                <textarea rows={3} value={featuresText} onChange={(e) => setFeaturesText(e.target.value)} placeholder="15+ games&#10;4 controllers&#10;Dock included" className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-xs text-white" />
              </div>
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-semibold text-slate-400">Product Image (Upload or URL)</label>
                <div className="flex flex-wrap items-center gap-2">
                  <input value={imageUrl} onChange={(e) => setImageUrl(e.target.value)} placeholder="https://... or upload below" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-xs text-white" />
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/20">
                    {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) void handleImageUpload(file);
                      }}
                    />
                  </label>
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-200 sm:col-span-2">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-rose-500" />
                Active (visible on public website &amp; booking form)
              </label>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300">Cancel</button>
              <button type="submit" disabled={saving || uploading} className="btn-primary-gradient rounded-xl px-5 py-2 text-xs font-bold text-white">
                {saving ? 'Saving...' : 'Save Product'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
