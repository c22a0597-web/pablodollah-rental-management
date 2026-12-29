import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatDateMY } from '../../lib/format';
import type { BlogPost } from '../../types/database';

export function BlogPreviewSection() {
  const [posts, setPosts] = useState<BlogPost[]>([]);

  useEffect(() => {
    supabase
      .from('blog_posts')
      .select('*')
      .eq('is_published', true)
      .order('published_at', { ascending: false })
      .limit(3)
      .then(({ data }) => {
        if (data) setPosts(data as BlogPost[]);
      });
  }, []);

  if (posts.length === 0) return null;

  return (
    <section id="blog" className="scroll-mt-20 py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-300">
              <BookOpen className="h-3.5 w-3.5" />
              Latest Guides &amp; News
            </span>
            <h2 className="mt-3 text-3xl font-black text-white sm:text-4xl">From Our Blog</h2>
          </div>
          <Link
            to="/blog"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-400 hover:text-blue-300"
          >
            View All Articles
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {posts.map((post) => (
            <Link
              key={post.id}
              to={`/blog/${post.slug}`}
              className="group flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-[#0d1220] transition hover:border-blue-500/40"
            >
              {post.cover_image_url && (
                <div className="h-48 overflow-hidden bg-black">
                  <img
                    src={post.cover_image_url}
                    alt={post.title}
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                </div>
              )}
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-rose-400">{post.category}</span>
                  <span className="text-slate-500">{formatDateMY(post.published_at)}</span>
                </div>
                <h3 className="mt-2 text-lg font-bold leading-snug text-white group-hover:text-blue-300">
                  {post.title}
                </h3>
                <p className="mt-2 line-clamp-3 flex-1 text-xs leading-relaxed text-slate-400">{post.excerpt}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-blue-400">
                  Read More <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
