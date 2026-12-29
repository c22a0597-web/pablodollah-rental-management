import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { Navbar } from '../components/public/Navbar';
import { Footer } from '../components/public/Footer';
import { supabase } from '../lib/supabase';
import { formatDateMY } from '../lib/format';
import type { BlogPost } from '../types/database';

export function BlogListPage() {
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    supabase
      .from('blog_posts')
      .select('*')
      .eq('is_published', true)
      .order('published_at', { ascending: false })
      .then(({ data }) => {
        setPosts((data ?? []) as BlogPost[]);
        setLoading(false);
      });
  }, []);

  return (
    <div className="flex min-h-screen flex-col bg-[#07090f] text-white">
      <Navbar />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
        <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Back to Home
        </Link>
        <h1 className="mt-4 text-3xl font-black sm:text-4xl">Pablodollah Rental Services Blog</h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-400">
          Gaming tips, console comparisons, and event planning guides for Selangor &amp; Kuala Lumpur.
        </p>

        {loading ? (
          <div className="flex items-center justify-center py-20 text-slate-400">
            <Loader2 className="mr-2 h-5 w-5 animate-spin text-rose-500" /> Loading articles...
          </div>
        ) : posts.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-dashed border-white/15 py-16 text-center text-sm text-slate-400">
            No blog posts published yet.
          </div>
        ) : (
          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {posts.map((post) => (
              <Link
                key={post.id}
                to={`/blog/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220] transition hover:border-blue-500/40"
              >
                {post.cover_image_url && (
                  <img src={post.cover_image_url} alt={post.title} className="h-52 w-full object-cover transition duration-500 group-hover:scale-105" />
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-rose-400">{post.category}</span>
                    <span className="text-slate-500">{formatDateMY(post.published_at)}</span>
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-white group-hover:text-blue-300">{post.title}</h2>
                  <p className="mt-2 flex-1 text-sm text-slate-400">{post.excerpt}</p>
                  <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-400">
                    Read Article <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>
      <Footer />
    </div>
  );
}
