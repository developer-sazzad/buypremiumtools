import Link from 'next/link';
import { serverFetch } from '@/lib/api/client';

export const metadata = { title: 'Blog & Guides' };

export default async function BlogPage() {
  const res = await serverFetch('/blog', 60);
  const posts = res?.data || [];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900">Digital Tools Blog & Guides</h1>
        <p className="text-sm text-slate-500 mt-1">Actionable insights on AI productivity, WordPress optimization, and software licensing.</p>
      </div>
      {posts.length === 0 ? (
        <div className="card p-12 text-center text-sm text-slate-500">No published blog posts yet.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {posts.map((post) => (
            <article key={post.id} className="card overflow-hidden hover:shadow-card-hover transition flex flex-col">
              {post.cover_image && (
                <Link href={`/blog/${post.slug}`} className="aspect-video block overflow-hidden bg-slate-100">
                  <img src={post.cover_image} alt={post.title} className="h-full w-full object-cover hover:scale-105 transition duration-300" />
                </Link>
              )}
              <div className="p-5 flex-1 flex flex-col">
                <span className="text-[11px] font-bold text-blue-600 uppercase">{post.category}</span>
                <Link href={`/blog/${post.slug}`} className="text-lg font-extrabold text-slate-900 hover:text-blue-600 mt-1.5 line-clamp-2">{post.title}</Link>
                <p className="text-xs text-slate-600 mt-2 line-clamp-3 flex-1">{post.excerpt}</p>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
