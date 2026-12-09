import { MODULES_REGISTRY } from '../data/modulesRegistry';
import { DEFAULT_TLD_DIRECTORY, normalizeTld } from '../data/tldDirectory';
import {
  ApplicabilityState,
  DomainRecord,
  ExportBundleV1,
  FactualModuleCounts,
  ModuleFieldValue,
  ModuleMetaState,
  ModulePayload,
  ModuleTruthState,
  TLD_RENEWAL_PHILOSOPHIES,
  TldDirectoryEntry,
  TldRenewalPhilosophy,
} from '../types/telemetry';

const INDEX_STORAGE_KEY = 'domainradar:index:v1';
const DOMAIN_KEY_PREFIX = 'domainradar:domain:v1:';
const ACTIVE_DOMAIN_ID_KEY = 'domainradar:active-domain-id:v1';
const TLD_DIRECTORY_STORAGE_KEY = 'domainradar:tld-directory:v1';

export function normalizeDomainInput(raw: string): string {
  let cleaned = raw.trim().toLowerCase();
  cleaned = cleaned.replace(/^https?:\/\//i, '');
  cleaned = cleaned.replace(/^www\./i, '');
  cleaned = cleaned.split('/')[0] ?? '';
  cleaned = cleaned.split('?')[0] ?? '';
  cleaned = cleaned.split('#')[0] ?? '';
  cleaned = cleaned.trim();
  return cleaned;
}

export function isValidDomainName(domain: string): boolean {
  if (!domain || domain.length < 3 || domain.length > 253) return false;
  if (/\s/.test(domain)) return false;
  const domainRegex = /^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/;
  return domainRegex.test(domain);
}

function generateRecordId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createDefaultModuleStates(timestamp: string): Record<string, ModuleMetaState> {
  const states: Record<string, ModuleMetaState> = {};
  for (const mod of MODULES_REGISTRY) {
    states[mod.id] = {
      applicabilityState: 'Active',
      updatedAt: timestamp,
    };
  }
  return states;
}

export function createDomainRecord(domainName: string): DomainRecord {
  const now = new Date().toISOString();
  return {
    id: generateRecordId(),
    domainName: normalizeDomainInput(domainName),
    createdAt: now,
    updatedAt: now,
    modulesData: {},
    moduleStates: createDefaultModuleStates(now),
  };
}

export function isModulePopulated(payload?: ModulePayload): boolean {
  if (!payload) return false;
  if (typeof payload.notes === 'string' && payload.notes.trim().length > 0) {
    return true;
  }
  if (Array.isArray(payload.selectedOptions) && payload.selectedOptions.length > 0) {
    return true;
  }
  if (payload.fields && typeof payload.fields === 'object') {
    for (const [key, val] of Object.entries(payload.fields)) {
      if (val === undefined || val === null) continue;
      if (
        ((key === 'nicheFit' ||
          key === 'radioClarity' ||
          key === 'visualBalance' ||
          key === 'commercialUsage' ||
          key === 'trendDirection' ||
          key === 'archiveHygieneStatus' ||
          key === 'snapshotPresenceStatus' ||
          key === 'spamhausDblStatus' ||
          key === 'dnsHistoryExclusiveState' ||
          key === 'trademarkStatus') &&
          val === 'Unchecked') ||
        ((key === 'hyphenatedPresence' || key === 'variantPresence') &&
          val === 'Not Checked')
      ) {
        continue;
      }
      if (key === 'currency' && val === 'USD') continue;
      if (typeof val === 'boolean') {
        if (val === true) return true;
        continue;
      }
      if (typeof val === 'string' && val.trim().length > 0) return true;
      if (typeof val === 'number' && !Number.isNaN(val)) return true;
      if (Array.isArray(val) && val.length > 0) return true;
    }
  }
  return false;
}

export function deriveModuleTruthState(
  record: DomainRecord | null,
  moduleId: string
): ModuleTruthState {
  if (!record) return 'Active & Unchecked';
  const meta = record.moduleStates[moduleId];
  if (meta?.applicabilityState === 'N/A · Skipped') {
    return 'N/A · Skipped';
  }
  return isModulePopulated(record.modulesData[moduleId])
    ? 'Active & Populated'
    : 'Active & Unchecked';
}

export function computeFactualCounts(record: DomainRecord | null): FactualModuleCounts {
  const total = MODULES_REGISTRY.length;
  if (!record) {
    return {
      total,
      activeTotal: total,
      populated: 0,
      unchecked: total,
      skipped: 0,
    };
  }

  let populated = 0;
  let unchecked = 0;
  let skipped = 0;

  for (const mod of MODULES_REGISTRY) {
    const truth = deriveModuleTruthState(record, mod.id);
    if (truth === 'N/A · Skipped') {
      skipped += 1;
    } else if (truth === 'Active & Populated') {
      populated += 1;
    } else {
      unchecked += 1;
    }
  }

  return {
    total,
    activeTotal: populated + unchecked,
    populated,
    unchecked,
    skipped,
  };
}

export function setModuleApplicability(
  record: DomainRecord,
  moduleId: string,
  applicabilityState: ApplicabilityState,
  skipReason?: string
): DomainRecord {
  const now = new Date().toISOString();
  const prevMeta = record.moduleStates[moduleId];
  const resolvedSkipReason =
    applicabilityState === 'N/A · Skipped'
      ? skipReason !== undefined
        ? skipReason.trim() || undefined
        : prevMeta?.skipReason
      : prevMeta?.skipReason;

  return {
    ...record,
    updatedAt: now,
    moduleStates: {
      ...record.moduleStates,
      [moduleId]: {
        applicabilityState,
        skipReason: resolvedSkipReason,
        updatedAt: now,
      },
    },
  };
}

export function updateModuleSkipReason(
  record: DomainRecord,
  moduleId: string,
  skipReason: string
): DomainRecord {
  const now = new Date().toISOString();
  const prevMeta = record.moduleStates[moduleId] ?? {
    applicabilityState: 'N/A · Skipped' as const,
    updatedAt: now,
  };

  return {
    ...record,
    updatedAt: now,
    moduleStates: {
      ...record.moduleStates,
      [moduleId]: {
        ...prevMeta,
        skipReason: skipReason.trim() || undefined,
        updatedAt: now,
      },
    },
  };
}

export function saveDomainRecordToStorage(record: DomainRecord): void {
  try {
    localStorage.setItem(`${DOMAIN_KEY_PREFIX}${record.id}`, JSON.stringify(record));
    const currentIndex = loadDomainIndex();
    if (!currentIndex.includes(record.id)) {
      localStorage.setItem(INDEX_STORAGE_KEY, JSON.stringify([record.id, ...currentIndex]));
    }
  } catch (err) {
    console.error('Failed to persist domain record to localStorage:', err);
  }
}

export function deleteDomainRecordFromStorage(domainId: string): void {
  try {
    localStorage.removeItem(`${DOMAIN_KEY_PREFIX}${domainId}`);
    const currentIndex = loadDomainIndex().filter((id) => id !== domainId);
    localStorage.setItem(INDEX_STORAGE_KEY, JSON.stringify(currentIndex));
  } catch (err) {
    console.error('Failed to remove domain record from localStorage:', err);
  }
}

function loadDomainIndex(): string[] {
  try {
    const raw = localStorage.getItem(INDEX_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function loadAllDomainsFromStorage(): DomainRecord[] {
  const records: DomainRecord[] = [];
  const seenIds = new Set<string>();

  try {
    const indexIds = loadDomainIndex();
    for (const id of indexIds) {
      const raw = localStorage.getItem(`${DOMAIN_KEY_PREFIX}${id}`);
      if (!raw) continue;
      const parsed = validateSingleDomainRecord(JSON.parse(raw));
      if (parsed.ok) {
        records.push(parsed.record);
        seenIds.add(parsed.record.id);
      }
    }

    // Fallback scan for any isolated domain keys not yet in the index
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (!key || !key.startsWith(DOMAIN_KEY_PREFIX)) continue;
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      try {
        const parsed = validateSingleDomainRecord(JSON.parse(raw));
        if (parsed.ok && !seenIds.has(parsed.record.id)) {
          records.push(parsed.record);
          seenIds.add(parsed.record.id);
        }
      } catch {
        // Ignore corrupted standalone key
      }
    }
  } catch (err) {
    console.error('Failed to load domains from localStorage:', err);
  }

  return records;
}

export function loadActiveDomainId(): string | null {
  try {
    return localStorage.getItem(ACTIVE_DOMAIN_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveDomainId(id: string | null): void {
  try {
    if (id) {
      localStorage.setItem(ACTIVE_DOMAIN_ID_KEY, id);
    } else {
      localStorage.removeItem(ACTIVE_DOMAIN_ID_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

function validateTldDirectoryEntry(
  input: unknown
): { ok: true; entry: TldDirectoryEntry } | { ok: false; error: string } {
  if (!isPlainObject(input)) {
    return { ok: false, error: 'TLD directory entry must be an object.' };
  }
  if (typeof input.tld !== 'string' || !input.tld.trim()) {
    return { ok: false, error: 'TLD directory entry is missing a valid "tld".' };
  }
  const normalized = normalizeTld(input.tld);
  if (!/^\.[a-z0-9-]+(\.[a-z0-9-]+)*$/.test(normalized)) {
    return { ok: false, error: `Invalid TLD format ("${input.tld}").` };
  }
  const renewalPhilosophy: TldRenewalPhilosophy =
    typeof input.renewalPhilosophy === 'string' &&
    (TLD_RENEWAL_PHILOSOPHIES as readonly string[]).includes(input.renewalPhilosophy)
      ? (input.renewalPhilosophy as TldRenewalPhilosophy)
      : 'Standard Renewal';
  const updatedAt =
    typeof input.updatedAt === 'string' && !Number.isNaN(Date.parse(input.updatedAt))
      ? input.updatedAt
      : new Date().toISOString();

  return {
    ok: true,
    entry: {
      tld: normalized,
      renewalPhilosophy,
      updatedAt,
    },
  };
}

export function loadTldDirectory(): TldDirectoryEntry[] {
  try {
    const raw = localStorage.getItem(TLD_DIRECTORY_STORAGE_KEY);
    if (!raw) {
      const seeded = [...DEFAULT_TLD_DIRECTORY];
      localStorage.setItem(TLD_DIRECTORY_STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [...DEFAULT_TLD_DIRECTORY];
    }
    const validEntries: TldDirectoryEntry[] = [];
    const seen = new Set<string>();
    for (const item of parsed) {
      const res = validateTldDirectoryEntry(item);
      if (res.ok && !seen.has(res.entry.tld)) {
        validEntries.push(res.entry);
        seen.add(res.entry.tld);
      }
    }
    return validEntries.length > 0 ? validEntries : [...DEFAULT_TLD_DIRECTORY];
  } catch {
    return [...DEFAULT_TLD_DIRECTORY];
  }
}

export function saveTldDirectory(entries: TldDirectoryEntry[]): void {
  try {
    localStorage.setItem(TLD_DIRECTORY_STORAGE_KEY, JSON.stringify(entries));
  } catch (err) {
    console.error('Failed to persist TLD directory to localStorage:', err);
  }
}

export function upsertTldDirectoryEntry(
  entries: TldDirectoryEntry[],
  nextEntry: Omit<TldDirectoryEntry, 'updatedAt'>
): TldDirectoryEntry[] {
  const normalized = normalizeTld(nextEntry.tld);
  const now = new Date().toISOString();
  const updated: TldDirectoryEntry = {
    tld: normalized,
    renewalPhilosophy: nextEntry.renewalPhilosophy,
    updatedAt: now,
  };
  const existingIdx = entries.findIndex((e) => e.tld === normalized);
  let nextList: TldDirectoryEntry[];
  if (existingIdx >= 0) {
    nextList = entries.map((e, i) => (i === existingIdx ? updated : e));
  } else {
    nextList = [updated, ...entries];
  }
  saveTldDirectory(nextList);
  return nextList;
}

export function mergeTldDirectories(
  existing: TldDirectoryEntry[],
  incoming: TldDirectoryEntry[],
  mode: ImportMergeMode
): { mergedDirectory: TldDirectoryEntry[]; addedTlds: number } {
  if (!incoming || incoming.length === 0) {
    return { mergedDirectory: existing, addedTlds: 0 };
  }
  const next = [...existing];
  let addedTlds = 0;

  for (const inc of incoming) {
    const idx = next.findIndex((e) => e.tld === inc.tld);
    if (idx === -1) {
      next.push(inc);
      addedTlds += 1;
    } else if (
      mode === 'merge-non-destructive' &&
      !next[idx].renewalPhilosophy &&
      inc.renewalPhilosophy
    ) {
      next[idx] = inc;
    }
  }
  return { mergedDirectory: next, addedTlds };
}

export function buildExportBundle(
  records: DomainRecord[],
  tldDirectory?: TldDirectoryEntry[]
): ExportBundleV1 {
  return {
    schema: 'domainradar.telemetry.bundle',
    version: 1,
    exportedAt: new Date().toISOString(),
    recordCount: records.length,
    records,
    ...(tldDirectory ? { tldDirectory } : {}),
  };
}

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function validateSingleDomainRecord(
  input: unknown
): { ok: true; record: DomainRecord } | { ok: false; error: string } {
  if (!isPlainObject(input)) {
    return { ok: false, error: 'Record must be a JSON object.' };
  }

  if (typeof input.id !== 'string' || input.id.trim().length === 0) {
    return { ok: false, error: 'Record is missing a valid string "id".' };
  }

  if (typeof input.domainName !== 'string' || input.domainName.trim().length === 0) {
    return { ok: false, error: `Record "${input.id}" is missing a valid "domainName".` };
  }

  const normalizedName = normalizeDomainInput(input.domainName);
  if (!isValidDomainName(normalizedName)) {
    return {
      ok: false,
      error: `Record "${input.id}" has an invalid domainName ("${input.domainName}").`,
    };
  }

  const now = new Date().toISOString();
  const createdAt =
    typeof input.createdAt === 'string' && !Number.isNaN(Date.parse(input.createdAt))
      ? input.createdAt
      : now;
  const updatedAt =
    typeof input.updatedAt === 'string' && !Number.isNaN(Date.parse(input.updatedAt))
      ? input.updatedAt
      : createdAt;

  const modulesData: Record<string, ModulePayload> = {};
  if (input.modulesData !== undefined) {
    if (!isPlainObject(input.modulesData)) {
      return { ok: false, error: `Record "${normalizedName}" has invalid "modulesData".` };
    }
    for (const [modId, payload] of Object.entries(input.modulesData)) {
      if (!isPlainObject(payload)) {
        return {
          ok: false,
          error: `Module data for "${modId}" in "${normalizedName}" must be an object.`,
        };
      }
      modulesData[modId] = {
        notes: typeof payload.notes === 'string' ? payload.notes : undefined,
        selectedOptions: Array.isArray(payload.selectedOptions)
          ? payload.selectedOptions.filter((x): x is string => typeof x === 'string')
          : undefined,
        fields: isPlainObject(payload.fields)
          ? (payload.fields as Record<string, ModuleFieldValue>)
          : undefined,
        updatedAt:
          typeof payload.updatedAt === 'string' && !Number.isNaN(Date.parse(payload.updatedAt))
            ? payload.updatedAt
            : updatedAt,
      };
    }
  }

  const moduleStates = createDefaultModuleStates(updatedAt);
  if (input.moduleStates !== undefined) {
    if (!isPlainObject(input.moduleStates)) {
      return { ok: false, error: `Record "${normalizedName}" has invalid "moduleStates".` };
    }
    for (const [modId, meta] of Object.entries(input.moduleStates)) {
      if (!isPlainObject(meta)) continue;
      const appState: ApplicabilityState =
        meta.applicabilityState === 'N/A · Skipped' ? 'N/A · Skipped' : 'Active';
      moduleStates[modId] = {
        applicabilityState: appState,
        skipReason:
          typeof meta.skipReason === 'string' && meta.skipReason.trim().length > 0
            ? meta.skipReason.trim()
            : undefined,
        updatedAt:
          typeof meta.updatedAt === 'string' && !Number.isNaN(Date.parse(meta.updatedAt))
            ? meta.updatedAt
            : updatedAt,
      };
    }
  }

  return {
    ok: true,
    record: {
      id: input.id.trim(),
      domainName: normalizedName,
      createdAt,
      updatedAt,
      modulesData,
      moduleStates,
    },
  };
}

export interface ImportValidationResult {
  valid: boolean;
  records: DomainRecord[];
  tldDirectory: TldDirectoryEntry[];
  errors: string[];
}

export function validateAndParseImportJson(rawText: string): ImportValidationResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      valid: false,
      records: [],
      tldDirectory: [],
      errors: ['File is not valid JSON syntax.'],
    };
  }

  let candidateList: unknown[] = [];
  let candidateTlds: unknown[] = [];

  if (Array.isArray(parsed)) {
    candidateList = parsed;
  } else if (isPlainObject(parsed)) {
    if (
      parsed.schema !== undefined &&
      parsed.schema !== 'domainradar.telemetry.bundle'
    ) {
      return {
        valid: false,
        records: [],
        tldDirectory: [],
        errors: [`Unsupported schema identifier: "${String(parsed.schema)}".`],
      };
    }
    if (parsed.version !== undefined && parsed.version !== 1) {
      return {
        valid: false,
        records: [],
        tldDirectory: [],
        errors: [`Unsupported bundle version: "${String(parsed.version)}".`],
      };
    }
    if (!Array.isArray(parsed.records)) {
      return {
        valid: false,
        records: [],
        tldDirectory: [],
        errors: ['JSON bundle must contain a "records" array.'],
      };
    }
    candidateList = parsed.records;
    if (parsed.tldDirectory !== undefined) {
      if (!Array.isArray(parsed.tldDirectory)) {
        return {
          valid: false,
          records: [],
          tldDirectory: [],
          errors: ['"tldDirectory" must be an array when present.'],
        };
      }
      candidateTlds = parsed.tldDirectory;
    }
  } else {
    return {
      valid: false,
      records: [],
      tldDirectory: [],
      errors: ['Root JSON value must be an export bundle object or an array of domain records.'],
    };
  }

  if (candidateList.length === 0 && candidateTlds.length === 0) {
    return {
      valid: false,
      records: [],
      tldDirectory: [],
      errors: ['No domain records or TLD directory entries found in the provided JSON payload.'],
    };
  }

  const validRecords: DomainRecord[] = [];
  const validTlds: TldDirectoryEntry[] = [];
  const errors: string[] = [];

  candidateList.forEach((item, index) => {
    const res = validateSingleDomainRecord(item);
    if (res.ok) {
      validRecords.push(res.record);
    } else {
      errors.push(`Record #${index + 1}: ${res.error}`);
    }
  });

  candidateTlds.forEach((item, index) => {
    const res = validateTldDirectoryEntry(item);
    if (res.ok) {
      validTlds.push(res.entry);
    } else {
      errors.push(`TLD Entry #${index + 1}: ${res.error}`);
    }
  });

  if (errors.length > 0) {
    return {
      valid: false,
      records: [],
      tldDirectory: [],
      errors,
    };
  }

  return {
    valid: true,
    records: validRecords,
    tldDirectory: validTlds,
    errors: [],
  };
}

export type ImportMergeMode = 'add-new-only' | 'merge-non-destructive';

export interface MergeImportSummary {
  mergedDomains: DomainRecord[];
  addedCount: number;
  mergedCount: number;
  skippedCount: number;
}

export function mergeImportedDomains(
  existing: DomainRecord[],
  incoming: DomainRecord[],
  mode: ImportMergeMode
): MergeImportSummary {
  const result = [...existing];
  let addedCount = 0;
  let mergedCount = 0;
  let skippedCount = 0;

  for (const inc of incoming) {
    const matchIdx = result.findIndex(
      (ex) => ex.id === inc.id || ex.domainName.toLowerCase() === inc.domainName.toLowerCase()
    );

    if (matchIdx === -1) {
      result.unshift(inc);
      addedCount += 1;
      continue;
    }

    if (mode === 'add-new-only') {
      skippedCount += 1;
      continue;
    }

    // Non-destructive merge: never overwrite populated local module payloads
    const current = result[matchIdx];
    const nextModulesData: Record<string, ModulePayload> = { ...current.modulesData };
    let didMergeAnything = false;

    for (const [modId, incPayload] of Object.entries(inc.modulesData)) {
      const existingPayload = nextModulesData[modId];
      if (!isModulePopulated(existingPayload) && isModulePopulated(incPayload)) {
        nextModulesData[modId] = incPayload;
        didMergeAnything = true;
      }
    }

    if (didMergeAnything) {
      result[matchIdx] = {
        ...current,
        updatedAt: new Date().toISOString(),
        modulesData: nextModulesData,
      };
      mergedCount += 1;
    } else {
      skippedCount += 1;
    }
  }

  return {
    mergedDomains: result,
    addedCount,
    mergedCount,
    skippedCount,
  };
}
