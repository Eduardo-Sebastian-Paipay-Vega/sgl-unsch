import React from 'react';
import { PageShell } from '@/shared/components/layout/PageShell';
import { SkeletonScreen } from '@/shared/system-states/SkeletonScreen';

export default function DashboardLoading() {
  return (
    <PageShell>
      <SkeletonScreen variant="table" rows={6} />
    </PageShell>
  );
}
