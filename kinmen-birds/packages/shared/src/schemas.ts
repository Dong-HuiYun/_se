import { z } from "zod";

// 金門本島、烈嶼的大致範圍，用來擋掉明顯不合理的座標
export const KINMEN_BOUNDS = { minLat: 24.38, maxLat: 24.55, minLng: 118.2, maxLng: 118.5 } as const;

export const reportStatusSchema = z.enum(["pending", "approved", "rejected"]);
export const reviewInputSchema = z.object({ status: reportStatusSchema });

export const reportInputSchema = z.object({
  birdSlug: z.string().min(1).max(64),
  lat: z.number().min(KINMEN_BOUNDS.minLat).max(KINMEN_BOUNDS.maxLat),
  lng: z.number().min(KINMEN_BOUNDS.minLng).max(KINMEN_BOUNDS.maxLng),
  observedAt: z.string().refine((s) => !Number.isNaN(Date.parse(s))),
  count: z.number().int().min(1).max(5000),
  observerName: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(500).optional(),
  turnstileToken: z.string().min(1).max(2048),
});

export type ReportInput = z.infer<typeof reportInputSchema>;

export const askInputSchema = z.object({
  question: z.string().trim().min(2).max(300),
  birdSlug: z.string().max(64).optional(),
});

export type AskInput = z.infer<typeof askInputSchema>;