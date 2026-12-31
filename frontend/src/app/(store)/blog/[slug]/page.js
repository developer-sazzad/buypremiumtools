import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverFetch } from '@/lib/api/client';

export default async function BlogDetailPage({ params }) {
  const { slug } = await params;
  const res = await serverFetch(`/blog/${slug}`, 120);
  const post = res?.data;
  if (!post) notFound();

  return (
    <article className="max-w-3xl mx-auto px-4 py-10 space-y-6">
      <Link href="/blog" className="text-xs font-semibold text-blue-600 hover:underline">← Back to Blog</Link>
      <div className="card overflow-hidden">
        {post.cover_image && <img src={post.cover_image} alt={post.title} className="w-full h-64 sm:h-80 object-cover" />}
        <div className="p-6 sm:p-10 space-y-4">
          <span className="rounded-full bg-blue-50 text-blue-700 font-bold text-xs px-3 py-0.5">{post.category}</span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">{post.title}</h1>
          <div className="text-sm sm:text-base text-slate-700 leading-relaxed whitespace-pre-line">{post.content}</div>
        </div>
      </div>
    </article>
  );
}
