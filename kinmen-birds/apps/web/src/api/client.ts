import type {
  AdminReportDto, AskResponse, BirdChatResponse, BirdDto, EcoAlertDto, EcoAlertInput, EcoStatus,
  GuessBirdResponse, InatLiveDto, KinmenWeatherDto, LiveChatInput, LiveMessageDto,
  QuizScoreDto, QuizScoreInput, ReportCommentDto, ReportCommentInput, ReportDto, ReportInput,
  ReportStatus, SightingDto, SpotCheckinDto, SpotCheckinInput, SpotCheckinSummaryDto,
} from "@kinmen/shared";

const BASE = import.meta.env.VITE_API_BASE ?? "";

export class ApiError extends Error {
  status: number;
  fields: string[];
  constructor(message: string, status: number, fields: string[] = []) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, init);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(data?.error ?? `HTTP ${res.status}`, res.status, data?.fields ?? []);
  return data as T;
}

export const mediaUrl = (key: string | null) => (key ? `${BASE}/api/media/${key}` : null);

export const fetchBirds = () => request<BirdDto[]>("/api/birds");
export const fetchSightings = () => request<SightingDto[]>("/api/sightings");
export const fetchReports = () => request<ReportDto[]>("/api/reports");

export const submitReport = (input: ReportInput, photo?: Blob) => {
  const form = new FormData(); // 不要手動設 Content-Type，瀏覽器會補上 boundary
  form.append("data", JSON.stringify(input));
  if (photo) form.append("photo", photo, "photo.jpg");
  return request<{ id: number; status: ReportStatus }>("/api/reports", { method: "POST", body: form });
};

export const askGuide = (question: string, birdSlug?: string) =>
  request<AskResponse>("/api/ai/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ question, birdSlug }),
  });

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

export const fetchAdminReports = (token: string, status: ReportStatus) =>
  request<AdminReportDto[]>(`/api/admin/reports?status=${status}`, { headers: auth(token) });

export const setReportStatus = (token: string, id: number, status: ReportStatus) =>
  request<{ id: number; status: ReportStatus }>(`/api/admin/reports/${id}`, {
    method: "PATCH",
    headers: { ...auth(token), "Content-Type": "application/json" },
    body: JSON.stringify({ status }),
  });

/** 永久刪除一筆回報與它的照片，無法復原 */
export const deleteReport = (token: string, id: number) =>
  request<{ id: number; deleted: boolean }>(`/api/admin/reports/${id}`, {
    method: "DELETE",
    headers: auth(token),
  });

export async function fetchAdminPhoto(token: string, key: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/admin/photo/${key}`, { headers: auth(token) });
  if (!res.ok) throw new ApiError("照片載入失敗", res.status);
  return res.blob();
}

export const toggleReportLike = (id: number) =>
  request<{ reportId: number; liked: boolean; likeCount: number }>(`/api/reports/${id}/like`, { method: "POST" });

export const fetchQuizLeaderboard = () => request<QuizScoreDto[]>("/api/quiz/leaderboard");

export const submitQuizScore = (input: QuizScoreInput) =>
  request<QuizScoreDto>("/api/quiz/score", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

export const fetchInatLive = () => request<InatLiveDto[]>("/api/inat-live");

export const fetchReportComments = (id: number) =>
request<ReportCommentDto[]>(`/api/reports/${id}/comments`);

export const postReportComment = (id: number, input: ReportCommentInput) =>
  request<ReportCommentDto>(`/api/reports/${id}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

export const guessBirdByFeatures = (description: string) =>
  request<GuessBirdResponse>("/api/ai/guess", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
  });

export const chatWithBird = (
  birdSlug: string,
  message: string,
  history?: { role: "user" | "assistant"; content: string }[]
) =>
  request<BirdChatResponse>("/api/ai/bird-chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ birdSlug, message, history }),
  });

export const fetchKinmenWeather = () => request<KinmenWeatherDto>("/api/weather");

export const fetchEcoAlerts = () => request<EcoAlertDto[]>("/api/eco-alerts");

export const submitEcoAlert = (input: EcoAlertInput, photo?: Blob) => {
  const form = new FormData();
  form.append("data", JSON.stringify(input));
  if (photo) form.append("photo", photo, "eco.jpg");
  return request<{ id: number; status: EcoStatus }>("/api/eco-alerts", { method: "POST", body: form });
};

export const fetchAdminEcoAlerts = (token: string, status: EcoStatus) =>
  request<EcoAlertDto[]>(`/api/admin/eco-alerts?status=${status}`, { headers: auth(token) });

export const setEcoAlertStatus = (token: string, id: number, status: EcoStatus, volunteerNote?: string) =>
  request<{ id: number; status: EcoStatus }>(`/api/admin/eco-alerts/${id}`, {
    method: "PATCH",
    headers: { ...auth(token), "Content-Type": "application/json" },
    body: JSON.stringify({ status, volunteerNote }),
  });

export const deleteEcoAlert = (token: string, id: number) =>
  request<{ id: number; deleted: boolean }>(`/api/admin/eco-alerts/${id}`, {
    method: "DELETE",
    headers: auth(token),
  });

export const fetchLiveChat = () => request<LiveMessageDto[]>("/api/community/chat");

export const postLiveChat = (input: LiveChatInput) =>
  request<LiveMessageDto>("/api/community/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });

export const deleteAdminChat = (token: string, id: number) =>
  request<{ id: number; deleted: boolean }>(`/api/admin/chat/${id}`, {
    method: "DELETE",
    headers: auth(token),
  });

export const fetchCheckins = () =>
  request<{ summaries: SpotCheckinSummaryDto[]; recent: SpotCheckinDto[] }>("/api/community/checkins");

export const postCheckin = (input: SpotCheckinInput) =>
  request<SpotCheckinDto>("/api/community/checkins", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });