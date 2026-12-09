/**
 * Rendered SVG of each icon by `name size`, filled by components/Icon.astro on first use.
 * An icon's markup depends on those two values alone, so one copy serves every request.
 */
export const iconHtml = new Map<string, string>();
