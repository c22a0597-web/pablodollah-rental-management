import { useEffect, useState, useCallback, type FormEvent } from 'react';
import { Loader2, Pencil, Plus, Trash2, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDateMY } from '../../lib/format';
import { useToast } from '../../components/common/Toast';
import { useAuth } from '../../contexts/AuthContext';
import type { BlogPost } from '../../types/database';

export function AdminBlogPage() {
  const { showToast } = useToast();
  const { isSuperAdmin } = useAuth();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BlogPost | null>(null);

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [category, setCategory] = useState('Gaming Guides');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('blog_posts')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) showToast(error.message, 'error');
    else setPosts((data ?? []) as BlogPost[]);
    setLoading(false);
  }, [showToast]);

  useEffect(() => {
    void loadPosts();
  }, [loadPosts]);

  const openAdd = () => {
    setEditing(null);
    setTitle('');
    setSlug('');
    setCategory('Gaming Guides');
    setExcerpt('');
    setContent('');
    setCoverUrl('');
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEdit = (p: BlogPost) => {
    setEditing(p);
    setTitle(p.title);
    setSlug(p.slug);
    setCategory(p.category);
    setExcerpt(p.excerpt);
    setContent(p.content);
    setCoverUrl(p.cover_image_url ?? '');
    setIsPublished(p.is_published);
    setModalOpen(true);
  };

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `blog/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
      const { error } = await supabase.storage
        .from('product-images')
        .upload(path, file, { upsert: true, contentType: file.type });
      if (error) throw error;
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      setCoverUrl(data.publicUrl);
      showToast('Cover image uploaded.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed.', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const genSlug =
        slug.trim() ||
        title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      const payload = {
        title: title.trim(),
        slug: genSlug,
        category: category.trim() || 'Gaming Guides',
        excerpt: excerpt.trim(),
        content: content.trim(),
        cover_image_url: coverUrl.trim() || null,
        is_published: isPublished,
        author_name: 'pablodollahrentalservices',
      };
      if (editing) {
        const { error } = await supabase.from('blog_posts').update(payload).eq('id', editing.id);
        if (error) throw error;
        showToast('Blog post updated.', 'success');
      } else {
        const { error } = await supabase.from('blog_posts').insert(payload);
        if (error) throw error;
        showToast('Blog post published!', 'success');
      }
      setModalOpen(false);
      void loadPosts();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: BlogPost) => {
    if (!isSuperAdmin) return;
    if (!window.confirm(`Delete article "${p.title}"?`)) return;
    const { error } = await supabase.from('blog_posts').delete().eq('id', p.id);
    if (error) showToast(error.message, 'error');
    else {
      showToast('Article deleted.', 'info');
      void loadPosts();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white">Blog Management</h1>
          <p className="text-sm text-slate-400">Create, edit, upload cover photos, and publish articles directly to /blog.</p>
        </div>
        <button onClick={openAdd} className="btn-primary-gradient inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white">
          <Plus className="h-4 w-4" /> New Article
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16 text-slate-400">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" /> Loading articles...
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((p) => (
            <div key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220]">
              {p.cover_image_url && <img src={p.cover_image_url} alt={p.title} className="h-40 w-full object-cover" />}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-blue-400">{p.category}</span>
                  <span className={p.is_published ? 'text-emerald-400' : 'text-amber-300'}>
                    {p.is_published ? 'Published' : 'Draft'}
                  </span>
                </div>
                <h3 className="mt-2 font-bold text-white">{p.title}</h3>
                <p className="mt-1 line-clamp-2 flex-1 text-xs text-slate-400">{p.excerpt}</p>
                <div className="mt-3 text-[11px] text-slate-500">{formatDateMY(p.published_at)}</div>
                <div className="mt-4 flex gap-2">
                  <button onClick={() => openEdit(p)} className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-white/15 bg-white/5 px-3 py-2 text-xs font-semibold text-white hover:bg-white/10">
                    <Pencil className="h-3.5 w-3.5" /> Edit
                  </button>
                  {isSuperAdmin && (
                    <button onClick={() => void handleDelete(p)} className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-rose-300 hover:bg-rose-500/20">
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
          <form onSubmit={handleSave} className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-3xl border border-white/15 bg-[#0c101b] p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">{editing ? 'Edit Article' : 'New Blog Article'}</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-white"><X className="h-5 w-5" /></button>
            </div>
            <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Article Title *" className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
            <div className="grid gap-3 sm:grid-cols-2">
              <input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category (e.g. Gaming Guides)" className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
              <input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="URL slug (optional, auto-generated)" className="rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
            </div>
            <textarea rows={2} value={excerpt} onChange={(e) => setExcerpt(e.target.value)} placeholder="Short summary shown on cards..." className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
            <textarea rows={6} required value={content} onChange={(e) => setContent(e.target.value)} placeholder="Full article content..." className="w-full rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-sm text-white" />
            <div className="flex flex-wrap items-center gap-2">
              <input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="Cover Image URL or upload" className="min-w-0 flex-1 rounded-xl border border-white/15 bg-[#07090f] px-3 py-2 text-xs text-white" />
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-blue-500/40 bg-blue-500/10 px-3 py-2 text-xs font-semibold text-blue-200 hover:bg-blue-500/20">
                {uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />} Upload Cover
                <input type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void handleUpload(f); }} />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-200">
              <input type="checkbox" checked={isPublished} onChange={(e) => setIsPublished(e.target.checked)} className="h-4 w-4 accent-rose-500" />
              Published (visible on public website)
            </label>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-xl border border-white/10 px-4 py-2 text-xs font-semibold text-slate-300">Cancel</button>
              <button type="submit" disabled={saving || uploading} className="btn-primary-gradient rounded-xl px-5 py-2 text-xs font-bold text-white">{saving ? 'Saving...' : 'Save Article'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
