/**
 * @fileoverview React Query helpers for component tests.
 */

import React, { type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

/**
 * Creates a query client with retries off and no garbage collection, for deterministic tests.
 * @returns A fresh query client.
 */
export function createTestQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity } },
  });
}

/**
 * Wraps children in a React Query provider.
 * @param props - Wrapper props.
 * @param props.children - Tree under test.
 * @param props.client - Client to use; a fresh test client by default.
 * @returns The provider element.
 */
export function QueryWrapper({
  children,
  client = createTestQueryClient(),
}: {
  children: ReactNode;
  client?: QueryClient;
}) {
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
