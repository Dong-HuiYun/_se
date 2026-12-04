import type {
  AdminReportDto, AskResponse, BirdDto, ReportDto, ReportInput, ReportStatus, SightingDto,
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

export async function fetchAdminPhoto(token: string, key: string): Promise<Blob> {
  const res = await fetch(`${BASE}/api/admin/photo/${key}`, { headers: auth(token) });
  if (!res.ok) throw new ApiError("照片載入失敗", res.status);
  return res.blob();
}