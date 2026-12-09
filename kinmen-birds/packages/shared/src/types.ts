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
  likeCount?: number;
  commentCount?: number;
}

export interface AdminReportDto extends ReportDto {
  status: ReportStatus;
  createdAt: string; // ISO
}

export interface AskResponse {
  answer: string;
}

export interface QuizScoreDto {
  id: number;
  nickname: string;
  score: number;
  total: number;
  timeMs: number;
  createdAt: string; // ISO
}

export interface InatLiveDto {
  obsId: number;
  birdSlug: string | null;
  nameZh: string;
  scientificName: string;
  observerName: string;
  observedOn: string; // YYYY-MM-DD
  placeGuess: string | null;
  lat: number | null;
  lng: number | null;
  obscured: boolean;
  photoUrl: string | null;
  uri: string;
}

export interface ReportCommentDto {
  id: number;
  reportId: number;
  parentId: number | null;
  authorName: string;
  content: string;
  createdAt: string; // ISO
}

export interface GuessBirdCandidate {
  birdSlug: string;
  nameZh: string;
  confidence: "high" | "medium" | "low";
  reason: string;
}

export interface GuessBirdResponse {
  candidates: GuessBirdCandidate[];
}

export interface BirdChatResponse {
  reply: string;
}

export type TimeOfDay = "dawn" | "day" | "dusk" | "night";

export interface KinmenWeatherDto {
  stationName: string;
  observedAt: string | null;
  weather: string | null;
  tempC: number | null;
  humidity: number | null;
  windSpeedMs: number | null;
  rainMm: number | null;
  sunrise: string | null; // "HH:mm"
  sunset: string | null;  // "HH:mm"
  timeOfDay: TimeOfDay;
  tip: string;
  source: "cwa" | "open-meteo" | "solar-only";
}

export type EcoCategory = "bird_net" | "fishing_net" | "injured_bird" | "trash";
export type EcoStatus = "pending" | "open" | "in_progress" | "resolved" | "rejected";

export const ECO_CATEGORY_LABEL: Record<EcoCategory, string> = {
  bird_net: "🕸️ 非法鳥網",
  fishing_net: "🪢 廢棄漁網",
  injured_bird: "🩹 受傷野鳥",
  trash: "🗑️ 棲地垃圾",
};

export const ECO_STATUS_LABEL: Record<EcoStatus, string> = {
  pending: "待審核",
  open: "待志工處理",
  in_progress: "志工處理中",
  resolved: "已清除結案",
  rejected: "已駁回",
};

export interface EcoAlertDto {
  id: number;
  category: EcoCategory;
  lat: number;
  lng: number;
  locationHint: string | null;
  description: string;
  photoKey: string | null;
  reporterName: string | null;
  status: EcoStatus;
  volunteerNote: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LiveMessageDto {
  id: number;
  authorName: string;
  message: string;
  birdSlug: string | null;
  birdNameZh: string | null;
  locationName: string | null;
  lat: number | null;
  lng: number | null;
  createdAt: string;
}

export interface SpotCheckinDto {
  id: number;
  locationName: string;
  birdSlug: string | null;
  birdNameZh: string | null;
  nickname: string;
  note: string | null;
  createdAt: string;
}

export interface SpotCheckinSummaryDto {
  locationName: string;
  totalCount: number;
  recent7dCount: number;
  latestNickname: string;
  latestAt: string;
}