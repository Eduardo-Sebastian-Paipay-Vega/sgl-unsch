import React from 'react';
import { cookies } from 'next/headers';
import DashboardClientLayout from './DashboardClientLayout';

const SIDEBAR_COOKIE = 'sgl_sidebar_collapsed';

/**
 * Layout del área autenticada (servidor). Lee la preferencia del sidebar de la cookie para que el primer
 * render ya tenga el ancho correcto, sin parpadeo ni warning de hidratación.
 */
export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const stored = (await cookies()).get(SIDEBAR_COOKIE)?.value;
  const defaultSidebarCollapsed = stored === '1' ? true : stored === '0' ? false : undefined;

  return (
    <DashboardClientLayout defaultSidebarCollapsed={defaultSidebarCollapsed}>{children}</DashboardClientLayout>
  );
}
