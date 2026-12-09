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

export const quizScoreInputSchema = z.object({
  nickname: z.string().trim().min(1).max(20),
  score: z.number().int().min(0).max(20),
  total: z.number().int().min(1).max(20),
  timeMs: z.number().int().min(500).max(600_000),
});

export type QuizScoreInput = z.infer<typeof quizScoreInputSchema>;

export const reportCommentInputSchema = z.object({
  authorName: z.string().trim().max(20).optional(),
  content: z.string().trim().min(1).max(300),
  parentId: z.number().int().positive().nullable().optional(),
});

export type ReportCommentInput = z.infer<typeof reportCommentInputSchema>;

export const guessBirdInputSchema = z.object({
  description: z.string().trim().min(2).max(200),
});

export type GuessBirdInput = z.infer<typeof guessBirdInputSchema>;

export const birdChatInputSchema = z.object({
  birdSlug: z.string().trim().min(1).max(64),
  message: z.string().trim().min(1).max(200),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().max(400),
      })
    )
    .max(6)
    .optional(),
});

export type BirdChatInput = z.infer<typeof birdChatInputSchema>;

export const ecoCategorySchema = z.enum(["bird_net", "fishing_net", "injured_bird", "trash"]);
export const ecoStatusSchema = z.enum(["pending", "open", "in_progress", "resolved", "rejected"]);

export const ecoAlertInputSchema = z.object({
  category: ecoCategorySchema,
  lat: z.number().min(KINMEN_BOUNDS.minLat).max(KINMEN_BOUNDS.maxLat),
  lng: z.number().min(KINMEN_BOUNDS.minLng).max(KINMEN_BOUNDS.maxLng),
  locationHint: z.string().trim().max(80).optional(),
  description: z.string().trim().min(3).max(400),
  reporterName: z.string().trim().max(20).optional(),
  turnstileToken: z.string().min(1).max(2048),
});
export type EcoAlertInput = z.infer<typeof ecoAlertInputSchema>;

export const ecoReviewInputSchema = z.object({
  status: ecoStatusSchema,
  volunteerNote: z.string().trim().max(200).optional(),
});

export const liveChatInputSchema = z.object({
  authorName: z.string().trim().max(20).optional(),
  message: z.string().trim().min(1).max(150),
  birdSlug: z.string().max(64).optional(),
  locationName: z.string().max(60).optional(),
  lat: z.number().min(KINMEN_BOUNDS.minLat).max(KINMEN_BOUNDS.maxLat).optional(),
  lng: z.number().min(KINMEN_BOUNDS.minLng).max(KINMEN_BOUNDS.maxLng).optional(),
});
export type LiveChatInput = z.infer<typeof liveChatInputSchema>;

export const spotCheckinInputSchema = z.object({
  locationName: z.string().trim().min(1).max(60),
  birdSlug: z.string().max(64).optional(),
  nickname: z.string().trim().max(20).optional(),
  note: z.string().trim().max(100).optional(),
});
export type SpotCheckinInput = z.infer<typeof spotCheckinInputSchema>;