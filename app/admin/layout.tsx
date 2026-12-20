import type { ReactNode } from 'react';
import '@/app/dashboard/member-dashboard.css';

export default function AdminLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return children;
}
