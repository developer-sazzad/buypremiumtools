import { redirect } from 'next/navigation';
export default function CustomerIndexRedirect() {
  redirect('/customer/dashboard');
}
