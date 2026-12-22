import { normalizePath } from '../utils/normalizePath';

const PAGE_KEYS = { '/': 'home', '/services/': 'services', '/portfolio/': 'portfolio' };

export function pageKey(pathname) {
    return PAGE_KEYS[normalizePath(pathname)] ?? 'default';
}
