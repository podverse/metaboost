'use client';

import { createContext, useContext } from 'react';

import type { BucketDetailNavTab } from '../components/table/bucketDetailNavCookie';

export type BucketDetailTabNavContextValue = {
  selectTab: (tab: BucketDetailNavTab) => void;
};

export const BucketDetailTabNavContext = createContext<BucketDetailTabNavContextValue | null>(null);

export function useBucketDetailTabNav(): BucketDetailTabNavContextValue | null {
  return useContext(BucketDetailTabNavContext);
}
