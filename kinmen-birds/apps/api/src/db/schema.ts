import { sqliteTable, text, integer, real, index, primaryKey } from "drizzle-orm/sqlite-core";
import { sql } from "drizzle-orm";

// ─── 鳥類基本資料 ───
export const birds = sqliteTable("birds", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  slug: text("slug").notNull().unique(),            // 例：black-faced-spoonbill
  nameZh: text("name_zh").notNull(),
  nameEn: text("name_en").notNull(),
  scientificName: text("scientific_name").notNull(),
  familyZh: text("family_zh"),
  description: text("description").notNull(),
  habits: text("habits"),                            // 習性、食性
  residency: text("residency", {
    enum: ["resident", "summer", "winter", "passage"], // 留鳥/夏候鳥/冬候鳥/過境鳥
  }).notNull(),
  presentMonths: text("present_months"),             // JSON 陣列字串，如 "[10,11,12,1,2,3]"
  iucnStatus: text("iucn_status"),                   // LC / NT / VU / EN / CR
  twProtectionLevel: text("tw_protection_level"),    // 台灣保育等級（I/II/III 或 null）
  // R2 物件鍵（存 key，不存完整 URL）
  imageKey: text("image_key"),                       // images/xxx.jpg
  audioKey: text("audio_key"),                       // audio/xxx.mp3
  imageCredit: text("image_credit"),   // 例：「Photo: 作者 / CC BY-SA 4.0 / Wikimedia Commons」
  audioCredit: text("audio_credit"),   // 例：「Recording: 錄音者 / CC BY-NC / Xeno-canto XC123456」
  modelKey: text("model_key"),                       // models/xxx.glb
  modelScale: real("model_scale").default(1),        // Three.js 縮放係數
  createdAt: integer("created_at", { mode: "timestamp" })
    .notNull().default(sql`(unixepoch())`),
  inatTaxonId: integer("inat_taxon_id"),
  obsCount: integer("obs_count"),
  monthCounts: text("month_counts"),   // 12 個月各自的目擊數，JSON 陣列
});

// ─── 棲地座標分佈（官方/研究資料，管理員維護） ───
export const sightings = sqliteTable(
  "sightings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    birdId: integer("bird_id").notNull().references(() => birds.id, { onDelete: "cascade" }),
    locationName: text("location_name").notNull(),   // 慈湖、陵水湖...
    lat: real("lat").notNull(),
    lng: real("lng").notNull(),
    habitatType: text("habitat_type"),               // 濕地/水庫/海岸/農田...
    bestSeason: text("best_season"),                 // 建議觀察季節
    abundance: text("abundance", {
      enum: ["rare", "uncommon", "common", "abundant"],
    }).default("common"),
    notes: text("notes"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    birdIdx: index("idx_sightings_bird").on(t.birdId),
    geoIdx: index("idx_sightings_geo").on(t.lat, t.lng),
  })
);

// ─── 使用者打卡回報（需通過 Turnstile） ───
export const userReports = sqliteTable(
  "user_reports",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    birdId: integer("bird_id").notNull().references(() => birds.id),
    lat: real("lat").notNull(),
    lng: real("lng").notNull(),
    observedAt: integer("observed_at", { mode: "timestamp" }).notNull(),
    count: integer("count").notNull().default(1),
    observerName: text("observer_name"),             // 暱稱，可匿名
    notes: text("notes"),
    photoKey: text("photo_key"),                     // 使用者上傳至 R2（階段三）
    status: text("status", { enum: ["pending", "approved", "rejected"] })
      .notNull().default("pending"),                 // 審核機制，避免垃圾資料直接上圖
    ipHash: text("ip_hash"),                         // SHA-256(IP + salt)，用於 rate limit，不存明碼
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    birdIdx: index("idx_reports_bird").on(t.birdId),
    statusIdx: index("idx_reports_status").on(t.status),
  })
);

// ─── AI 呼叫紀錄（只存 IP 雜湊，用於頻率限制） ───
export const aiRequests = sqliteTable(
  "ai_requests",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    ipHash: text("ip_hash").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    ipTimeIdx: index("idx_ai_ip_time").on(t.ipHash, t.createdAt),
    timeIdx: index("idx_ai_time").on(t.createdAt),
  })
);

// ─── 鳥友回報按讚（每組 IP 雜湊對每筆回報最多讚一次）───
export const reportLikes = sqliteTable(
  "report_likes",
  {
    reportId: integer("report_id").notNull().references(() => userReports.id, { onDelete: "cascade" }),
    ipHash: text("ip_hash").notNull(),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.reportId, t.ipHash] }),
    reportIdx: index("idx_report_likes_report").on(t.reportId),
  })
);

// ─── 聽音辨鳥大挑戰排行榜 ───
export const quizScores = sqliteTable(
  "quiz_scores",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    nickname: text("nickname").notNull(),
    score: integer("score").notNull(),
    total: integer("total").notNull(),
    timeMs: integer("time_ms").notNull(),
    ipHash: text("ip_hash"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    rankIdx: index("idx_quiz_rank").on(t.score, t.timeMs),
    ipTimeIdx: index("idx_quiz_ip_time").on(t.ipHash, t.createdAt),
  })
);

// ─── iNaturalist 金門近期真實鳥訊快取（由 Cron Trigger 定時同步）───
export const inatLiveSightings = sqliteTable(
  "inat_live_sightings",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    obsId: integer("obs_id").notNull().unique(),
    birdSlug: text("bird_slug"),
    nameZh: text("name_zh").notNull(),
    scientificName: text("scientific_name").notNull(),
    observerName: text("observer_name").notNull(),
    observedOn: text("observed_on").notNull(),
    placeGuess: text("place_guess"),
    lat: real("lat"),
    lng: real("lng"),
    obscured: integer("obscured", { mode: "boolean" }).notNull().default(false),
    photoUrl: text("photo_url"),
    uri: text("uri").notNull(),
    syncedAt: integer("synced_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    obsDateIdx: index("idx_inat_live_date").on(t.observedOn),
  })
);

// ─── 鳥友回報評論與回覆 ───
export const reportComments = sqliteTable(
  "report_comments",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    reportId: integer("report_id").notNull().references(() => userReports.id, { onDelete: "cascade" }),
    parentId: integer("parent_id"), // 若為回覆某則留言則存該留言 id；主留言為 null
    authorName: text("author_name").notNull(),
    content: text("content").notNull(),
    ipHash: text("ip_hash"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    reportTimeIdx: index("idx_comments_report_time").on(t.reportId, t.createdAt),
    ipTimeIdx: index("idx_comments_ip_time").on(t.ipHash, t.createdAt),
  })
);

// ─── 生態維護與危機通報（鳥網／漁網／傷鳥／垃圾）───
export const ecoAlerts = sqliteTable(
  "eco_alerts",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    category: text("category", { enum: ["bird_net", "fishing_net", "injured_bird", "trash"] }).notNull(),
    lat: real("lat").notNull(),
    lng: real("lng").notNull(),
    locationHint: text("location_hint"),
    description: text("description").notNull(),
    photoKey: text("photo_key"),
    reporterName: text("reporter_name"),
    status: text("status", { enum: ["pending", "open", "in_progress", "resolved", "rejected"] })
      .notNull()
      .default("pending"),
    volunteerNote: text("volunteer_note"),
    ipHash: text("ip_hash"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
    updatedAt: integer("updated_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    statusIdx: index("idx_eco_status").on(t.status),
    ipTimeIdx: index("idx_eco_ip_time").on(t.ipHash, t.createdAt),
  })
);

// ─── 即時鳥況文字佈告欄（搭配彈幕）───
export const liveMessages = sqliteTable(
  "live_messages",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    authorName: text("author_name").notNull(),
    message: text("message").notNull(),
    birdSlug: text("bird_slug"),
    birdNameZh: text("bird_name_zh"),
    locationName: text("location_name"),
    lat: real("lat"),
    lng: real("lng"),
    ipHash: text("ip_hash"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    timeIdx: index("idx_live_msg_time").on(t.createdAt),
    ipTimeIdx: index("idx_live_msg_ip").on(t.ipHash, t.createdAt),
  })
);

// ─── 鳥點足跡打卡 ───
export const spotCheckins = sqliteTable(
  "spot_checkins",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    locationName: text("location_name").notNull(),
    birdSlug: text("bird_slug"),
    birdNameZh: text("bird_name_zh"),
    nickname: text("nickname").notNull(),
    note: text("note"),
    ipHash: text("ip_hash"),
    createdAt: integer("created_at", { mode: "timestamp" })
      .notNull().default(sql`(unixepoch())`),
  },
  (t) => ({
    locTimeIdx: index("idx_checkin_loc_time").on(t.locationName, t.createdAt),
    ipTimeIdx: index("idx_checkin_ip_time").on(t.ipHash, t.createdAt),
  })
);