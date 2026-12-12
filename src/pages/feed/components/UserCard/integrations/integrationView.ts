/**
 * @fileoverview Validates a user's saved hub integrations before the card renders them: drops
 * unknown providers, off-host links and images, and orders sections by the hub order.
 */

import type { FeedUser, IntegrationProvider } from '../../../../../types/feed';
import {
  INTEGRATION_PROVIDERS,
  MAX_INTEGRATION_ITEMS,
  hostAllowed,
  integrationProvider,
  type IntegrationLayout,
} from './integrationProviders';

export type IntegrationItemView = {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  link: string;
};

export type IntegrationView = {
  provider: Exclude<IntegrationProvider, 'pinterest'>;
  name: string;
  layout: IntegrationLayout;
  url: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  items: IntegrationItemView[];
};

/**
 * Parses an https URL on an allowed host.
 * @param raw - URL string.
 * @param hosts - Allowed hostnames (a leading dot allows subdomains).
 * @returns The normalized URL, or an empty string.
 */
export function safeHttpsUrl(raw: unknown, hosts: string[]): string {
  if (typeof raw !== 'string' || !raw || !hosts.length) return '';
  try {
    const url = new URL(raw);
    if (url.protocol !== 'https:' || !hostAllowed(url.hostname, hosts)) return '';
    return url.toString();
  } catch {
    return '';
  }
}

/**
 * Trims a value to a short display string.
 * @param value - Raw value.
 * @param max - Maximum length.
 * @returns The text, or an empty string.
 */
function text(value: unknown, max = 120): string {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

/**
 * Card sections for a user's hub integrations, in hub order. Pinterest is rendered separately.
 * @param user - Candidate or signed-in user.
 * @returns Safe sections; a section with no usable link is dropped.
 */
export function integrationViews(user: FeedUser | null | undefined): IntegrationView[] {
  const saved = Array.isArray(user?.integrations) ? user?.integrations ?? [] : [];
  const views: IntegrationView[] = [];
  for (const entry of saved) {
    const info = entry && integrationProvider(String(entry.provider));
    if (!info || info.id === 'pinterest') continue;
    if (views.some((view) => view.provider === info.id)) continue;
    const url = safeHttpsUrl(entry.url, info.linkHosts);
    if (!url) continue;
    const rawItems = Array.isArray(entry.items) ? entry.items : [];
    const items: IntegrationItemView[] = [];
    for (const item of rawItems) {
      if (items.length >= MAX_INTEGRATION_ITEMS) break;
      if (!item) continue;
      const imageUrl = safeHttpsUrl(item.imageUrl, info.imageHosts);
      const title = text(item.title);
      if (!imageUrl && !title) continue;
      const link = safeHttpsUrl(item.link, info.linkHosts) || url;
      items.push({
        id: text(item.id, 80) || `${info.id}-${items.length}`,
        title,
        subtitle: text(item.subtitle),
        imageUrl,
        link,
      });
    }
    views.push({
      provider: info.id as IntegrationView['provider'],
      name: info.name,
      layout: info.layout,
      url,
      title: text(entry.title, 80) || info.cardTitle,
      subtitle: text(entry.subtitle, 80),
      imageUrl: safeHttpsUrl(entry.imageUrl, info.imageHosts),
      items,
    });
  }
  const order = INTEGRATION_PROVIDERS.map((entry) => entry.id);
  return views.sort((a, b) => order.indexOf(a.provider) - order.indexOf(b.provider));
}
