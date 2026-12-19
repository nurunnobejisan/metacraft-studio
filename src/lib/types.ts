export type ProvenanceStatus = 'measured' | 'estimated' | 'unavailable';

export interface SheetInputRow {
  id: string;
  pageName: string;            // Mapped from "Pages"
  url: string;                 // Mapped from "Url"
  extraColumns?: Record<string, string>;
}

export interface CrawledPageData {
  status: ProvenanceStatus;
  httpStatus: number | null;
  finalUrl: string;
  oldTitle: string;
  oldTitleLength: number;
  oldMetaDescription: string;
  oldMetaLength: number;
  h1: string;
  headings: string[];          // Top H2/H3s
  breadcrumbs: string[];
  schemaTypes: string[];       // Extracted JSON-LD @type values
  bodyExcerpt: string;         // Boilerplate-stripped main content (~1200 chars)
  detectedBrand: string;
  detectedLocation: string;
  error?: string;
}

export interface SectionStrategy {
  section: string;             // Auto-detected, 100% user-editable
  recommendation: string;      // Auto-suggested, 100% user-editable
  pinnedKeyword?: string;      // Optional user override
  userEdited: boolean;
}

export interface GeneratedMetadata {
  keywordFocus: string;
  newTitle: string;
  newTitleLength: number;
  newTitlePixels: number;
  newMetaDescription: string;
  newMetaLength: number;
  newMetaPixels: number;
  ctaUsed: string | null;
  engine: 'ollama' | 'deterministic';
  violations: string[];        // Empty array = 100% compliant
}

export interface WorkspaceRow {
  input: SheetInputRow;
  crawl?: CrawledPageData;
  strategy: SectionStrategy;
  generated?: GeneratedMetadata;
}

export interface GuardrailsConfig {
  titleMin: number;
  titleMax: number;
  titleMaxPixels: number;
  metaMin: number;
  metaMax: number;
  metaMaxPixels: number;
  bannedTerms: string[];
  preferredCtas: string[];
  primaryCtas: string[];
}

export interface SectionDefinition {
  name: string;
  urlPatterns: string[];
  keywordSignals: string[];
  defaultRecommendation: string;
  preferredCtas: string[];
}
