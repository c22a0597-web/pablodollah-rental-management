import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Loader2 } from 'lucide-react';
import { Navbar } from '../components/public/Navbar';
import { Footer } from '../components/public/Footer';
import { supabase } from '../lib/supabase';
import { formatDateMY } from '../lib/format';
import type { BlogPost } from '../types/database';

export function BlogDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const [post, setPost] = useState<BlogPost | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;
    supabase
      .from('blog_posts')
      .select('*')
      .eq('slug', slug)
      .eq('is_published', true)
      .maybeSingle()
      .then(({ data }) => {
        setPost((data as BlogPost) || null);
        setLoading(false);
      });
  }, [slug]);

  return (
    <div className="flex min-h-screen flex-col bg-[#07090f] text-white">
      <Navbar />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-14 sm:px-6">
        <Link to="/blog" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to Blog
        </Link>

        {loading ? (
          <div className="flex items-center justify-center py-24 text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" /> Loading article...
          </div>
        ) : !post ? (
          <div className="mt-10 rounded-2xl border border-white/10 bg-[#0d1220] p-10 text-center">
            <h1 className="text-xl font-bold">Article not found</h1>
            <Link to="/blog" className="btn-primary-gradient mt-5 inline-block rounded-xl px-5 py-2.5 text-sm font-bold">
              Browse Blog
            </Link>
          </div>
        ) : (
          <article className="mt-6">
            <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className="rounded-full bg-rose-500/15 px-3 py-1 text-rose-300">{post.category}</span>
              <span className="text-slate-400">{formatDateMY(post.published_at)}</span>
              <span className="text-slate-500">By {post.author_name}</span>
            </div>
            <h1 className="mt-4 text-3xl font-black leading-tight text-white sm:text-4xl">{post.title}</h1>
            <p className="mt-3 text-base text-slate-300">{post.excerpt}</p>
            {post.cover_image_url && (
              <img
                src={post.cover_image_url}
                alt={post.title}
                className="mt-8 w-full rounded-3xl border border-white/10 object-cover max-h-[420px]"
              />
            )}
            <div className="mt-8 space-y-4 text-sm leading-relaxed text-slate-200 whitespace-pre-line sm:text-base">
              {post.content}
            </div>
            <div className="mt-12 rounded-2xl border border-blue-500/30 bg-blue-500/10 p-6 text-center">
              <h2 className="text-lg font-bold text-white">Ready to rent your console?</h2>
              <p className="mt-1 text-xs text-slate-300">Fast booking across Selangor &amp; Kuala Lumpur.</p>
              <Link to="/#booking" className="btn-primary-gradient mt-4 inline-block rounded-xl px-6 py-2.5 text-sm font-bold text-white">
                Book Now
              </Link>
            </div>
          </article>
        )}
      </main>
      <Footer />
    </div>
  );
}
