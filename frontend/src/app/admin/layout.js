'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard, Package, FolderTree, ShoppingBag, Users, CreditCard, Sparkles,
  KeyRound, Tag, FileUp, LifeBuoy, FileText, BarChart3, Settings, MessageSquare,
} from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { getStoredToken } from '@/lib/api/client';
import { SessionLoader } from '@/components/ui/DashboardUI';
import DashboardShell from '@/layouts/DashboardShell';

const ADMIN_NAV = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/live-chat', label: 'Support & Chat', icon: MessageSquare },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/categories', label: 'Categories', icon: FolderTree },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/payments', label: 'Payments', icon: CreditCard },
  { href: '/admin/subscriptions', label: 'Subscriptions', icon: Sparkles },
  { href: '/admin/licenses', label: 'Licenses', icon: KeyRound },
  { href: '/admin/coupons', label: 'Coupons', icon: Tag },
  { href: '/admin/downloads', label: 'Downloads', icon: FileUp },
  { href: '/admin/blog', label: 'Blog', icon: FileText },
  { href: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { href: '/admin/settings', label: 'Settings', icon: Settings },
];

export default function AdminLayout({ children }) {
  const router = useRouter();
  const { user, authLoading } = useApp();

  useEffect(() => {
    if (!authLoading) {
      if (!user || !getStoredToken()) {
        router.replace('/login');
      } else if (!user.isAdmin) {
        router.replace('/customer/dashboard');
      }
    }
  }, [authLoading, user, router]);

  if (authLoading || !user || !getStoredToken() || !user.isAdmin) {
    return <SessionLoader text="Verifying administrator privileges..." />;
  }

  return (
    <DashboardShell portal="admin" navItems={ADMIN_NAV}>
      {children}
    </DashboardShell>
  );
}
