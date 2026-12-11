import React from 'react';
import { SkeletonScreen } from '@/shared/system-states/SkeletonScreen';

export default function SystemLoading() {
  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <SkeletonScreen variant="cards" rows={6} />
    </main>
  );
}
