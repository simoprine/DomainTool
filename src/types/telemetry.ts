export type ApplicabilityState = 'Active' | 'N/A · Skipped';

export type ModuleTruthState =
  | 'Active & Populated'
  | 'Active & Unchecked'
  | 'N/A · Skipped';

export interface ModuleOptionDefinition {
  id: string;
  label: string;
  definition: string;
}

export interface ModuleDefinition {
  number: number;
  id: string;
  title: string;
  category:
    | 'Identity & Structure'
    | 'Demand & Market'
    | 'History & Risk'
    | 'Valuation & Liquidity'
    | 'Operations & Thesis';
  summary: string;
  definition: string;
  scaffoldOptions: readonly ModuleOptionDefinition[];
}

export interface CrossTldLeadEntry {
  id: string;
  extension: string;
  operationalStatus: string;
  nicheRelevance: string;
  activityRecency: string;
  entityType: string;
  entityTypeCustom?: string;
  buyerScale: string;
  buyerScaleCustom?: string;
  primaryUrl: string;
  primaryUrlManuallyEdited?: boolean;
  redirectTargetUrl: string;
  listingPlatform?: string;
  askingPrice?: number;
  askingCurrency?: string;
  parkingPlatform?: string;
  emails: string;
  emailsList?: string[];
  phoneNumbers: string;
  phoneNumbersList?: string[];
  socialsProfiles: string;
  socialsProfilesList?: string[];
  intelNotes: string;
}

export interface HyphenatedTwinEntry {
  id: string;
  twinString: string;
  splitType: string;
  splitNote: string;
  registeredTlds: string[];
  tldDetails: CrossTldLeadEntry[];
}

export interface VariantTwinEntry {
  id: string;
  variantSld: string;
  modificationPattern: string;
  registeredTlds?: string[];
  tldDetails: CrossTldLeadEntry[];
}

export interface ReversedTwinEntry {
  id: string;
  reversedSld: string;
  reverseVariantType: string;
  tldDetails: CrossTldLeadEntry[];
}

export interface SvCpcEntry {
  id: string;
  geographicScope: string;
  sv?: number;
  cpc?: number;
  cpcCurrency: string;
  matchContext: string;
  notes: string;
}

export type AppraisalValueFormat = 'Exact' | 'Range' | 'Below Threshold';

export interface ExternalAppraisalEntry {
  id: string;
  sourceTool: string;
  sourceToolCustom?: string;
  valueFormat: AppraisalValueFormat;
  exactValue?: number;
  minValue?: number;
  maxValue?: number;
  belowThresholdLabel?: string;
  currency: string;
  capturedAt: string;
  contextNote: string;
}

export interface WaybackObservationEntry {
  id: string;
  historicalSpan: string;
  observationNote: string;
}

export interface SerpLeadVaultEntry {
  id: string;
  buyerScale: string;
  buyerScaleCustom?: string;
  primaryUrl: string;
  redirectTargetUrl: string;
  emailsList: string[];
  phoneNumbersList: string[];
  socialsProfilesList: string[];
  intelNotes: string;
}

export interface SerpPaidAdEntry {
  id: string;
  locale: string;
  localeCustom?: string;
  queryType: string;
  adPresence: string;
  leadVaults?: SerpLeadVaultEntry[];
  advertiserLeadClues?: string;
  buyerScale?: string;
  buyerScaleCustom?: string;
  primaryUrl?: string;
  redirectTargetUrl?: string;
  emailsList?: string[];
  phoneNumbersList?: string[];
  socialsProfilesList?: string[];
  intelNotes?: string;
}

export interface HistoricalWordSaleCountEntry {
  id: string;
  wordOrComponent: string;
  saleCount?: number;
  timeframeOrNote: string;
}

export interface HistoricalSaleEntry {
  id: string;
  scope: string;
  targetDomainOrTerm: string;
  price?: number;
  currency: string;
  basisTag: string;
  basisTagCustom?: string;
  saleDateOrYear: string;
  venue: string;
  venueCustom?: string;
  note?: string;
}

export type ModuleFieldValue =
  | string
  | number
  | boolean
  | string[]
  | CrossTldLeadEntry[]
  | HyphenatedTwinEntry[]
  | VariantTwinEntry[]
  | ReversedTwinEntry[]
  | SvCpcEntry[]
  | ExternalAppraisalEntry[]
  | WaybackObservationEntry[]
  | SerpPaidAdEntry[]
  | HistoricalWordSaleCountEntry[]
  | HistoricalSaleEntry[];

export interface ModulePayload {
  notes?: string;
  selectedOptions?: string[];
  fields?: Record<string, ModuleFieldValue>;
  updatedAt: string;
}

export interface ModuleMetaState {
  applicabilityState: ApplicabilityState;
  skipReason?: string;
  updatedAt: string;
}

export interface DomainRecord {
  id: string;
  domainName: string;
  createdAt: string;
  updatedAt: string;
  modulesData: Record<string, ModulePayload>;
  moduleStates: Record<string, ModuleMetaState>;
}

export interface FactualModuleCounts {
  total: number;
  activeTotal: number;
  populated: number;
  unchecked: number;
  skipped: number;
}

export type TldRenewalPhilosophy =
  | 'Standard Renewal'
  | 'High-Base Renewal'
  | 'Tiered / Variable Premium';

export const TLD_RENEWAL_PHILOSOPHIES: readonly TldRenewalPhilosophy[] = [
  'Standard Renewal',
  'High-Base Renewal',
  'Tiered / Variable Premium',
] as const;

export const COMMON_CURRENCIES = [
  'USD',
  'EUR',
  'GBP',
  'CAD',
  'AUD',
  'JPY',
] as const;

export interface TldDirectoryEntry {
  tld: string;
  renewalPhilosophy: TldRenewalPhilosophy;
  updatedAt: string;
}

export interface ExportBundleV1 {
  schema: 'domainradar.telemetry.bundle';
  version: 1;
  exportedAt: string;
  recordCount: number;
  records: DomainRecord[];
  tldDirectory?: TldDirectoryEntry[];
}
