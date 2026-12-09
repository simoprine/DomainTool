import { ModuleDefinition } from '../types/telemetry';

export const MODULES_REGISTRY: readonly ModuleDefinition[] = [
  {
    number: 1,
    id: 'lexical-identity',
    title: 'TLD & Renewal Telemetry',
    category: 'Identity & Structure',
    summary:
      'Auto-extracted TLD lookup, renewal philosophy, and verified registrar renewal cost with flexible currency.',
    definition:
      'Captures objective extension classification from the local editable TLD directory and verified registration and annual renewal fees in any currency without numeric scoring.',
    scaffoldOptions: [
      {
        id: 'single-word-dictionary',
        label: 'Single-Word Dictionary',
        definition:
          'Second-level domain is a standalone standard dictionary word without prefixes, suffixes, hyphens, or numerals.',
      },
      {
        id: 'two-word-compound',
        label: 'Two-Word Compound',
        definition:
          'Concatenation of two distinct meaningful words (e.g., verb+noun or modifier+noun) with natural semantic pairing.',
      },
      {
        id: 'coined-neologism',
        label: 'Coined / Neologism',
        definition:
          'Invented portmanteau or abstract brandable string not found as a standard dictionary entry.',
      },
    ],
  },
  {
    number: 2,
    id: 'brandability-phonetics',
    title: 'Structure & Character Profile',
    category: 'Identity & Structure',
    summary:
      'Automatic SLD and full-domain character counts, manual word count, structural composition flags (including adjacent double letters), and Radio Test auditory clarity.',
    definition:
      'Captures objective character counts, human-entered word count, neutral character-composition flags including adjacent double letters, and manual Radio Test auditory/spelling clarity without numeric scores or verdicts.',
    scaffoldOptions: [
      {
        id: 'single-word-monolith',
        label: 'Single-Word / Monolith',
        definition:
          'SLD consists of a single indivisible word or standalone token.',
      },
      {
        id: 'multi-word-compound',
        label: 'Multi-Word Compound',
        definition:
          'SLD combines two or more distinct semantic words concatenated or separated.',
      },
    ],
  },
  {
    number: 4,
    id: 'search-volume-cpc',
    title: 'Commercial Compound Usage Telemetry',
    category: 'Demand & Market',
    summary:
      'Whole-unit commercial compound usage classification and observation notes evaluating the domain strictly as one unified phrase.',
    definition:
      'Evaluates the domain strictly as a single unified compound/phrase—distinguishing real-world commercial adoption from general language familiarity without scoring standalone words or computing synthetic scores.',
    scaffoldOptions: [
      {
        id: 'active-commercial-phrase',
        label: 'Active Commercial Phrase',
        definition:
          'The exact unified compound is actively used across live businesses, commercial products, SaaS categories, or industry buyer terminology.',
      },
      {
        id: 'clear-commercial-concept',
        label: 'Clear Commercial Concept',
        definition:
          'The unified compound expresses an immediately recognizable commercial product, service, or B2B/B2C category.',
      },
    ],
  },
  {
    number: 5,
    id: 'serp-competition',
    title: 'Cross-TLD Footprint & End-User Lead Intelligence Telemetry',
    category: 'Demand & Market',
    summary:
      'Total Taken TLDs count alongside granular extension entries with operational status, niche relevance, activity recency, and collapsible Entity & Lead Vaults.',
    definition:
      'Captures total cross-TLD registration count alongside granular extension-level operational status, niche relevance, activity recency, and collapsible end-user entity & contact lead vaults without numeric scoring.',
    scaffoldOptions: [
      {
        id: 'live-end-users',
        label: 'Active Cross-TLD End Users',
        definition:
          'One or more alternative extensions host live commercial websites operating in a direct or adjacent niche.',
      },
      {
        id: 'lead-vault-captured',
        label: 'Entity & Lead Intel Logged',
        definition:
          'Entity profile, buyer scale, URLs, and contact channels recorded for active extensions.',
      },
    ],
  },
  {
    number: 6,
    id: 'trademark-legal',
    title: 'Hyphenated Twins Telemetry',
    category: 'Demand & Market',
    summary:
      'Observed Hyphenated Count alongside hyphenated twin entries with split patterns and collapsible extension-level lead vaults.',
    definition:
      'Captures observed hyphenated twin counts, exact hyphenated twin strings with split patterns, and collapsible extension-level operational status & end-user lead vaults without numeric scoring or automated verdicts.',
    scaffoldOptions: [
      {
        id: 'hyphenated-observed',
        label: 'Hyphenated Twins Observed',
        definition:
          'One or more hyphenated variations of the target SLD are registered or actively operating across extensions.',
      },
      {
        id: 'none-observed',
        label: 'None Observed (Count = 0)',
        definition:
          'Manual hyphenated-twin check found zero registered or active hyphenated equivalents.',
      },
    ],
  },
  {
    number: 7,
    id: 'whois-chronology',
    title: 'Affix, Plural & Variant Twins Telemetry',
    category: 'Demand & Market',
    summary:
      'Observed Variant Count alongside variant SLD entries with modification patterns and collapsible extension-level lead vaults.',
    definition:
      'Captures observed affix, plural/singular, and character/digit variant twin counts, exact variant SLD entries, and collapsible extension-level operational status & end-user lead vaults without numeric scoring or automated verdicts.',
    scaffoldOptions: [
      {
        id: 'variants-observed',
        label: 'Variant Twins Observed',
        definition:
          'One or more affix, plural/singular, or character/digit variants of the target domain are registered or active.',
      },
      {
        id: 'none-observed',
        label: 'None Observed',
        definition:
          'Manual variant twin inspection found no notable registered or active affix/plural variants.',
      },
    ],
  },
  {
    number: 8,
    id: 'wayback-history',
    title: 'Reversed Word-Order Twins Telemetry',
    category: 'Demand & Market',
    summary:
      'Observed Reversed Count alongside reversed word-order twin entries with variant types and collapsible extension-level lead vaults.',
    definition:
      'Captures observed reversed word-order twin counts, exact reversed SLD strings with optional reverse variant classification, and collapsible extension-level operational status & end-user lead vaults without numeric scoring or automated verdicts.',
    scaffoldOptions: [
      {
        id: 'reversed-observed',
        label: 'Reversed Twins Observed',
        definition:
          'One or more reversed word-order equivalents of the target domain are registered or active across extensions.',
      },
      {
        id: 'none-observed',
        label: 'None Observed (Count = 0)',
        definition:
          'Manual reversed word-order inspection found zero registered or active reversed equivalents.',
      },
    ],
  },
  {
    number: 9,
    id: 'backlink-profile',
    title: 'Search Volume (SV) & Cost-Per-Click (CPC) Telemetry',
    category: 'Demand & Market',
    summary:
      'Multi-market manual Monthly Search Volume (SV) and Cost-Per-Click (CPC) telemetry across Global or specific countries with Null vs. 0 distinction.',
    definition:
      'Captures raw manual Monthly Search Volume (search demand) and Cost-Per-Click (advertiser competition/commercial intent) across Global or country-level scopes with flexible currency, query context, and explicit Null vs. 0 distinction—without automated scoring.',
    scaffoldOptions: [
      {
        id: 'sv-cpc-recorded',
        label: 'Search Demand & CPC Logged',
        definition:
          'Monthly search volume and/or CPC figures have been manually recorded for Global or targeted country markets.',
      },
      {
        id: 'zero-demand-confirmed',
        label: 'Zero SV / CPC Confirmed',
        definition:
          'Checked search volume and/or CPC and explicitly recorded numeric 0 / 0.00 (distinct from unchecked).',
      },
    ],
  },
  {
    number: 10,
    id: 'traffic-typein',
    title: 'Search Trend Direction Telemetry (Google Trends)',
    category: 'Demand & Market',
    summary:
      'Manual Google Trends relative search interest direction selector (Rising, Declining, Steady, Seasonal / Volatile, Insufficient / No Data) and optional trend note.',
    definition:
      'Captures a manual reading of relative search interest trajectory from Google Trends alongside timeframe, region, and curve observations—without automated scoring or buy/pass verdicts.',
    scaffoldOptions: [
      {
        id: 'trend-direction-logged',
        label: 'Google Trends Direction Logged',
        definition:
          'Relative search interest trajectory has been manually inspected in Google Trends and classified.',
      },
      {
        id: 'insufficient-trend-data',
        label: 'Insufficient / No Data Confirmed',
        definition:
          'Term was manually checked in Google Trends and returned insufficient search volume to display a curve.',
      },
    ],
  },
  {
    number: 11,
    id: 'tld-saturation',
    title: 'External Appraisals Telemetry',
    category: 'Valuation & Liquidity',
    summary:
      'Optional time-stamped log of third-party automated appraisals supporting Exact, Range, and Below Threshold formats.',
    definition:
      'Captures time-stamped reference estimates from external automated appraisal tools across Exact, Min–Max Range, and Below Threshold formats without averaging, scoring, or treating tool outputs as guaranteed prices.',
    scaffoldOptions: [
      {
        id: 'appraisals-logged',
        label: 'External Appraisals Logged',
        definition:
          'One or more time-stamped reference appraisals from third-party automated tools have been recorded.',
      },
      {
        id: 'below-threshold-logged',
        label: 'Below-Threshold Estimate Logged',
        definition:
          'Third-party tool returned a low/below-threshold estimate (e.g., < $100) recorded explicitly.',
      },
    ],
  },
  {
    number: 12,
    id: 'end-user-density',
    title: 'Wayback Machine & Historical Archive Telemetry',
    category: 'History & Risk',
    summary:
      'Direct Wayback Machine snapshot presence selector (Active, Broken, No Snapshots), repeatable Historical Span entries, and Archive Observation Note.',
    definition:
      'Captures factual Wayback Machine snapshot presence (Active Snapshots, Broken Snapshots, or No Snapshots), repeatable capture year spans, and archive observation notes without automated scoring or buy/pass verdicts.',
    scaffoldOptions: [
      {
        id: 'active-snapshots-logged',
        label: 'Active Snapshots Logged',
        definition:
          'Wayback Machine returned working historical captures with capture spans and notes recorded.',
      },
      {
        id: 'broken-or-no-snapshots',
        label: 'Broken / No Snapshots Confirmed',
        definition:
          'Manual archive check found only broken captures or zero historical snapshots.',
      },
    ],
  },
  {
    number: 13,
    id: 'industry-vertical',
    title: 'Spamhaus DBL Telemetry',
    category: 'History & Risk',
    summary:
      'Manual Spamhaus Domain Block List (DBL) reputation status selector alongside optional delisting and return-code notes.',
    definition:
      'Records manual Spamhaus DBL inspection status (Clean, Not Clean / Listed, Listed Previously - Delisted, or unset) and return-code/delisting notes as factual security telemetry without automated scoring or verdicts.',
    scaffoldOptions: [
      {
        id: 'dbl-clean-verified',
        label: 'DBL Clean',
        definition:
          'Manual Spamhaus DBL lookup confirmed the domain is not currently listed on any active blocklist zone.',
      },
      {
        id: 'dbl-listed-or-delisted',
        label: 'DBL Listed / Delisting Logged',
        definition:
          'Manual Spamhaus DBL lookup recorded an active listing or prior delisting status.',
      },
    ],
  },
  {
    number: 14,
    id: 'comparable-sales',
    title: 'DNS History Telemetry',
    category: 'History & Risk',
    summary:
      'Passive DNS history screenshot attachment (upload, drag-and-drop, or paste with lightbox inspection) and clean observation notes.',
    definition:
      'Manual DNS History Telemetry: Manual passive DNS inspection reveals underlying infrastructure, drop/catch, aftermarket hopping, and ownership trail signals via attached DNS history screenshots and factual notes—without acting as an automated score or buy/pass verdict.',
    scaffoldOptions: [
      {
        id: 'dns-screenshot-attached',
        label: 'DNS History Screenshot Attached',
        definition:
          'Passive DNS history capture uploaded, dropped, or pasted with local storage optimization.',
      },
      {
        id: 'dns-notes-logged',
        label: 'DNS History Notes Logged',
        definition:
          'Manual observations on nameserver history, infrastructure shifts, or ownership trail recorded.',
      },
    ],
  },
  {
    number: 15,
    id: 'marketplace-venue-fit',
    title: 'Google SERP Paid Ads Telemetry',
    category: 'Demand & Market',
    summary:
      'Multi-locale Google SERP paid ads log tracking region, query format (SLD Phrase / Exact Domain / Both), ad density, and multiple collapsible Lead & Intel Vaults per check.',
    definition:
      'Manual Google SERP Paid Ads Telemetry: Observes real-time advertiser presence (sponsored text ads and shopping/product ads) and supports multiple independent collapsible Lead & Intel Vaults per locale check without acting as an automated score or buy/pass verdict.',
    scaffoldOptions: [
      {
        id: 'serp-commercial-ads-observed',
        label: 'Paid SERP Ads Observed',
        definition:
          'Active sponsored text ads or Google Shopping placements were observed in one or more checked locales.',
      },
      {
        id: 'serp-no-paid-ads',
        label: 'No Paid Ads Confirmed',
        definition:
          'Manual Google SERP inspection found zero paid text or shopping ads for the checked locale and query.',
      },
    ],
  },
  {
    number: 16,
    id: 'acquisition-cost-basis',
    title: 'Domain Authority (DA/PA), Spam Score & Domain Age Telemetry',
    category: 'History & Risk',
    summary:
      'Unified manual readings for Moz DA (0–100), PA (0–100), Spam Score (%), structured WHOIS Domain Age (Years, Months, Days or N/A / Hidden), and context notes.',
    definition:
      'Manual DA/PA, Spam Score & Domain Age Telemetry: Records manual third-party authority/spam metrics and WHOIS age readings as factual reference telemetry—never an automated score or buy/pass verdict.',
    scaffoldOptions: [
      {
        id: 'dapa-spam-age-logged',
        label: 'DA / PA / Spam / Age Logged',
        definition:
          'Manual third-party authority metrics, Spam Score (%), and WHOIS age readings have been recorded.',
      },
      {
        id: 'age-na-hidden',
        label: 'Domain Age N/A / Hidden',
        definition:
          'WHOIS/registry age was checked and recorded as unavailable or hidden.',
      },
    ],
  },
  {
    number: 17,
    id: 'pricing-architecture',
    title: 'Trademark Telemetry',
    category: 'History & Risk',
    summary:
      'Manual trademark registry status selector alongside optional Jurisdiction & Class and Trademark Note fields.',
    definition:
      'Manual Trademark Telemetry: Records factual reference findings from external trademark registries and lookup tools (USPTO, EUIPO, WIPO, etc.) without acting as legal advice, a numeric score, or an automated buy/pass verdict.',
    scaffoldOptions: [
      {
        id: 'tm-clear-checked',
        label: 'Clear / No Exact Match',
        definition:
          'Manual trademark lookup found no exact live or pending mark matching the domain term.',
      },
      {
        id: 'tm-match-noted',
        label: 'Active / Pending Match Logged',
        definition:
          'Manual trademark lookup recorded an active, pending, dead, or generic/multi-holder finding with class context.',
      },
    ],
  },
  {
    number: 18,
    id: 'outbound-inquiries',
    title: 'Historical Sales Telemetry',
    category: 'Valuation & Liquidity',
    summary:
      'Audit date & recency window, multi-scope sales coverage chips (exact, twins, component words, or no sales), repeatable per-word sale counts, and individual sale entries.',
    definition:
      'Manual Historical Sales Telemetry: Records factual comparable sales across exact domains, twins, and component words alongside audit date and recency window as objective market context—never an automated score, price guarantee, or buy/pass verdict.',
    scaffoldOptions: [
      {
        id: 'exact-or-twin-sales-logged',
        label: 'Exact / Twin Sales Logged',
        definition:
          'Verified or reported historical sales were logged for the exact domain, TLD/hyphenated/variant twins, or component words.',
      },
      {
        id: 'no-recorded-sales',
        label: 'No Recorded Sales Found',
        definition:
          'Manual sales database inspection returned zero recorded transactions across inspected layers.',
      },
    ],
  },
] as const;
