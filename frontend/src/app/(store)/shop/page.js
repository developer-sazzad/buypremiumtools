import { Suspense } from 'react';
import ShopClient from '@/components/store/ShopClient';

export const metadata = {
  title: 'Shop Digital Products',
  description: 'Browse AI subscriptions, WordPress themes, plugins, website templates, and verified software license keys.',
};

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="max-w-[1420px] mx-auto p-8 text-sm text-slate-500">Loading shop...</div>}>
      <ShopClient />
    </Suspense>
  );
}
