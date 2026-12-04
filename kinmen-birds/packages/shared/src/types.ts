export type Residency = "resident" | "summer" | "winter" | "passage";
export type Abundance = "rare" | "uncommon" | "common" | "abundant";

export interface BirdDto {
  id: number;
  slug: string;
  nameZh: string;
  nameEn: string;
  scientificName: string;
  familyZh: string | null;
  description: string;
  habits: string | null;
  residency: Residency;
  presentMonths: number[];
  iucnStatus: string | null;
  twProtectionLevel: string | null;
  imageKey: string | null;
  audioKey: string | null;
  imageCredit: string | null;
  audioCredit: string | null;
  modelKey: string | null;
  modelScale: number;
  inatTaxonId: number | null;
  obsCount: number | null;
  monthCounts: number[];
}

export interface SightingDto {
  id: number;
  birdSlug: string;
  nameZh: string;
  nameEn: string;
  residency: Residency;
  locationName: string;
  lat: number;
  lng: number;
  habitatType: string | null;
  bestSeason: string | null;
  abundance: Abundance | null;
  notes: string | null;
}

export const RESIDENCY_LABEL: Record<Residency, string> = {
  resident: "留鳥",
  summer: "夏候鳥",
  winter: "冬候鳥",
  passage: "過境鳥",
};

export const ABUNDANCE_LABEL: Record<Abundance, string> = {
  rare: "稀少",
  uncommon: "不常見",
  common: "常見",
  abundant: "大量",
};

export type ReportStatus = "pending" | "approved" | "rejected";

export interface LatLng {
  lat: number;
  lng: number;
}

/** 公開顯示用（只有已通過的回報） */
export interface ReportDto {
  id: number;
  birdSlug: string;
  nameZh: string;
  lat: number;
  lng: number;
  observedAt: string; // ISO
  count: number;
  observerName: string | null;
  notes: string | null;
  photoKey: string | null;
}

export interface AdminReportDto extends ReportDto {
  status: ReportStatus;
  createdAt: string; // ISO
}

export interface AskResponse {
  answer: string;
}