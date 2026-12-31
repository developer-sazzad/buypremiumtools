import Header from '@/components/store/Header';
import Footer from '@/components/store/Footer';
import CartDrawer from '@/components/store/CartDrawer';
import AuthDrawer from '@/components/store/AuthDrawer';
import SalesChatbot from '@/components/store/SalesChatbot';

export default function StoreLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col">
      <Header />
      <CartDrawer />
      <AuthDrawer />
      <main className="flex-1 pt-[72px]">{children}</main>
      <Footer />
      <SalesChatbot />
    </div>
  );
}
