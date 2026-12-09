import {
  TldDirectoryEntry,
  TldRenewalPhilosophy,
} from '../types/telemetry';

export const RENEWAL_PHILOSOPHY_DEFINITIONS: Record<
  TldRenewalPhilosophy,
  string
> = {
  'Standard Renewal':
    'Predictable wholesale-aligned annual renewal pricing across registrars (typically low double-digit USD per year).',
  'High-Base Renewal':
    'Elevated uniform annual base renewal cost enforced by the registry (common on .ai, .io, and specialized ccTLDs), impacting multi-year holding basis.',
  'Tiered / Variable Premium':
    'Registry applies non-uniform premium renewal tiers to specific short or dictionary strings that exceed standard extension pricing.',
};

export const FINANCIAL_AUDIT_DEFINITIONS = {
  verified:
    'Annual renewal fee has been directly verified against the target registrar or registry pricing schedule, accounting for any premium tier.',
  unverified:
    'Renewal fee is estimated or unconfirmed; verify exact registrar renewal rate (including multi-year minimums or premium tiers) before committing capital.',
} as const;

const SEED_TIMESTAMP = '2026-01-01T00:00:00.000Z';

export const DEFAULT_TLD_DIRECTORY: readonly TldDirectoryEntry[] = [
  { tld: '.com', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.ai', renewalPhilosophy: 'High-Base Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.io', renewalPhilosophy: 'High-Base Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.org', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.net', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.co', renewalPhilosophy: 'High-Base Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.dev', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.app', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.tech', renewalPhilosophy: 'Tiered / Variable Premium', updatedAt: SEED_TIMESTAMP },
  { tld: '.cloud', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.xyz', renewalPhilosophy: 'Tiered / Variable Premium', updatedAt: SEED_TIMESTAMP },
  { tld: '.shop', renewalPhilosophy: 'Tiered / Variable Premium', updatedAt: SEED_TIMESTAMP },
  { tld: '.pro', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.info', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.biz', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.us', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.uk', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.co.uk', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.de', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.ca', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.me', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.gg', renewalPhilosophy: 'High-Base Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.so', renewalPhilosophy: 'High-Base Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.tv', renewalPhilosophy: 'High-Base Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.cc', renewalPhilosophy: 'Standard Renewal', updatedAt: SEED_TIMESTAMP },
  { tld: '.vc', renewalPhilosophy: 'High-Base Renewal', updatedAt: SEED_TIMESTAMP },
];

const KNOWN_MULTI_PART_TLDS = new Set([
  'co.uk',
  'org.uk',
  'me.uk',
  'net.uk',
  'com.au',
  'net.au',
  'org.au',
  'co.nz',
  'co.jp',
  'com.br',
  'co.in',
  'com.mx',
  'co.za',
]);

export function normalizeTld(rawTld: string): string {
  const trimmed = rawTld.trim().toLowerCase().replace(/^\.+/, '');
  return trimmed ? `.${trimmed}` : '';
}

export function extractTldFromDomain(domainName: string): string {
  const clean = domainName.trim().toLowerCase();
  if (!clean || !clean.includes('.')) return '';
  const parts = clean.split('.').filter(Boolean);
  if (parts.length < 2) return '';
  if (parts.length >= 3) {
    const lastTwo = `${parts[parts.length - 2]}.${parts[parts.length - 1]}`;
    if (KNOWN_MULTI_PART_TLDS.has(lastTwo)) {
      return `.${lastTwo}`;
    }
  }
  return `.${parts[parts.length - 1]}`;
}
