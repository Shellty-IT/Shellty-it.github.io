export function normalizePath(pathname) {
    const segments = pathname.split('/').filter(Boolean);
    return segments.length > 0 ? `/${segments.join('/')}/` : '/';
}
