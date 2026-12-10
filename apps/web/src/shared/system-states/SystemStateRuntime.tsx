'use client';

import React from 'react';
import { OfflineIndicator } from './OfflineIndicator';
import { ForceUpdateGate } from './ForceUpdateGate';
import { GlobalBlockingLoaderHost } from './FullPageLoader';

export function SystemStateRuntime() {
  const minAppVersion = process.env.NEXT_PUBLIC_MIN_APP_VERSION;

  return (
    <>
      <OfflineIndicator />
      <ForceUpdateGate minVersion={minAppVersion} />
      <GlobalBlockingLoaderHost />
    </>
  );
}
