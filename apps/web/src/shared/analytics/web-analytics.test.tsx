import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { WebAnalyticsBeacon } from './WebAnalyticsBeacon';
import { resolveWebAnalyticsToken } from './web-analytics';

const TOKEN = '0123456789abcdef0123456789abcdef';

describe('Web Analytics (C-06)', () => {
  it('queda desactivado sin token o con un token mal formado', () => {
    expect(resolveWebAnalyticsToken(undefined)).toBeNull();
    expect(resolveWebAnalyticsToken('')).toBeNull();
    expect(resolveWebAnalyticsToken('"><script>alert(1)</script>')).toBeNull();
    expect(renderToStaticMarkup(<WebAnalyticsBeacon token={null} />)).toBe('');
  });

  it('con token válido emite solo el beacon de Cloudflare, sin cookies', () => {
    expect(resolveWebAnalyticsToken(` ${TOKEN} `)).toBe(TOKEN);
    const html = renderToStaticMarkup(<WebAnalyticsBeacon token={TOKEN} />);
    expect(html).toContain('https://static.cloudflareinsights.com/beacon.min.js');
    expect(html).toContain('defer');
    expect(html).toContain(TOKEN);
    expect(html).not.toMatch(/cookie/i);
  });
});
