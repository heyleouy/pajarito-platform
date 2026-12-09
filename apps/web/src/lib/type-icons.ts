import type { IconName } from '../components/Icon.astro';

/** Lucide icon per property type, shared by every demand tile and header. */
export const typeIcon: Record<string, IconName> = {
  apartment: 'building',
  house: 'house',
  land: 'trees',
  office: 'briefcase',
  commercial: 'store',
  building: 'tower',
  other: 'layers',
};
