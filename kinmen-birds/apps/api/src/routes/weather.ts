import { Hono } from "hono";
import type { KinmenWeatherDto, TimeOfDay } from "@kinmen/shared";
import type { AppEnv } from "../env";

export const weatherRoute = new Hono<AppEnv>();

const CWA_HEADERS = {
  "User-Agent": "KinmenBirdsMap/1.0 (+https://kinmen-birds.pages.dev)",
  Accept: "application/json",
};

const validNum = (v: unknown): number | null => {
  const n = Number(v);
  return Number.isFinite(n) && n > -90 ? n : null;
};

const toMinutes = (hhmm: string): number | null => {
  const m = /^(\d{1,2}):(\d{2})/.exec(hhmm.trim());
  if (!m) return null;
  return Number(m[1]) * 60 + Number(m[2]);
};

function computeTimeOfDay(nowMin: number, sunrise: string, sunset: string): TimeOfDay {
  const sr = toMinutes(sunrise) ?? 6 * 60 + 25;
  const ss = toMinutes(sunset) ?? 17 * 60 + 25;
  if (nowMin >= sr - 30 && nowMin <= sr + 90) return "dawn";
  if (nowMin >= ss - 75 && nowMin <= ss + 30) return "dusk";
  if (nowMin > sr + 90 && nowMin < ss - 75) return "day";
  return "night";
}

function wmoToText(code: number | null): string | null {
  if (code === null) return null;
  if (code === 0) return "晴";
  if (code <= 2) return "多雲時晴";
  if (code === 3) return "陰天";
  if (code === 45 || code === 48) return "有霧";
  if (code <= 67 || (code >= 80 && code <= 82)) return "有雨";
  if (code >= 95) return "雷雨";
  return "多雲";
}

function buildTip(dto: Omit<KinmenWeatherDto, "tip">): string {
  const month = new Date(Date.now() + 8 * 3_600_000).getUTCMonth() + 1;
  const isWinter = month >= 11 || month <= 3;
  const isSummer = month >= 4 && month <= 8;

  if ((dto.rainMm ?? 0) >= 0.5 || dto.weather?.includes("雨")) {
    return "🌧️ 金門目前有雨，建議在車內或室內避雨賞鳥，也可先玩「3D 互動」與「聽音挑戰」！";
  }
  if ((dto.windSpeedMs ?? 0) >= 8) {
    return "💨 海邊風勢較強，水鳥多會躲在背風的雙鯉湖、陵水湖或太湖，建議轉往內陸湖泊！";
  }
  if (dto.timeOfDay === "dusk") {
    return isWinter
      ? `🌇 接近日落（${dto.sunset}）黃金時刻！快去慈湖或雙鯉湖看上千隻鸕鷀排隊歸巢！`
      : `🌇 接近日落（${dto.sunset}）黃金時刻！夕陽光線柔和，適合去慈湖或浯江溪口看水鳥。`;
  }
  if (dto.timeOfDay === "dawn") {
    return isSummer
      ? "🌄 清晨鳥鳴最熱鬧！微風好天氣超適合去士校路或三多路看栗喉蜂虎與戴勝！"
      : "🌄 清晨鳥類最活躍！適合到太武山玉章路或三多路散步聽鳥鳴、找戴勝與黃尾鴝！";
  }
  if (dto.timeOfDay === "night") {
    return `🌙 天色已暗（明日日出約 ${dto.sunrise}），可以先用 AI 問答或跟 3D 鳥聊天預習明天路線！`;
  }
  const tempText = dto.tempC !== null ? `${dto.tempC}°C ` : "";
  return `☀️ 金門目前 ${tempText}${dto.weather ?? "天氣良好"}（日落 ${dto.sunset}），非常適合去慈湖、玉章路實地賞鳥！`;
}

weatherRoute.get("/", async (c) => {
  const cache = (caches as unknown as { default?: Cache }).default;
  const noCache = c.req.query("nocache") === "1";
  const cacheKey = new Request(c.req.url.split("?")[0], { method: "GET" });
  if (cache && !noCache) {
    const cached = await cache.match(cacheKey);
    if (cached) return cached;
  }

  const tw = new Date(Date.now() + 8 * 3_600_000);
  const today = tw.toISOString().slice(0, 10);
  const nowMin = tw.getUTCHours() * 60 + tw.getUTCMinutes();
  const key = c.env.CWA_API_KEY?.trim();

  let stationName = "金門氣象站";
  let observedAt: string | null = null;
  let weather: string | null = null;
  let tempC: number | null = null;
  let humidity: number | null = null;
  let windSpeedMs: number | null = null;
  let rainMm: number | null = null;
  let sunrise = "06:30";
  let sunset = "17:20";
  let source: "cwa" | "open-meteo" | "solar-only" = "solar-only";

  if (key) {
    const obs1 = `https://opendata.cwa.gov.tw/api/v1/rest/datastore/O-A0003-001?Authorization=${encodeURIComponent(key)}&StationId=467110`;
    const obs2 = `https://opendata.cwa.gov.tw/api/v1/rest/datastore/O-A0001-001?Authorization=${encodeURIComponent(key)}&StationId=C0W150,C0W140,C0W160`;
    const sunUrl = `https://opendata.cwa.gov.tw/api/v1/rest/datastore/A-B0062-001?Authorization=${encodeURIComponent(key)}&CountyName=${encodeURIComponent("金門縣")}&Date=${today}`;

    const [r1, r2, rSun] = await Promise.allSettled([
      fetch(obs1, { headers: CWA_HEADERS, signal: AbortSignal.timeout(6000) }),
      fetch(obs2, { headers: CWA_HEADERS, signal: AbortSignal.timeout(6000) }),
      fetch(sunUrl, { headers: CWA_HEADERS, signal: AbortSignal.timeout(6000) }),
    ]);

    for (const r of [r1, r2]) {
      if (source === "cwa") break;
      if (r.status === "rejected") {
        console.error("CWA obs fetch rejected:", r.reason);
        continue;
      }
      if (!r.value.ok) {
        console.error("CWA obs HTTP error:", r.value.status);
        continue;
      }
      try {
        const json = (await r.value.json()) as {
          records?: {
            Station?: {
              StationName?: string;
              ObsTime?: { DateTime?: string };
              WeatherElement?: {
                Weather?: string;
                AirTemperature?: unknown;
                RelativeHumidity?: unknown;
                WindSpeed?: unknown;
                Now?: { Precipitation?: unknown };
              };
            }[];
          };
        };
        const st = json.records?.Station?.[0];
        const we = st?.WeatherElement;
        if (st && we) {
          source = "cwa";
          stationName = st.StationName ? `${st.StationName}站` : "金門氣象站";
          observedAt = st.ObsTime?.DateTime ?? null;
          weather = we.Weather && we.Weather !== "-99" ? we.Weather : null;
          tempC = validNum(we.AirTemperature);
          humidity = validNum(we.RelativeHumidity);
          windSpeedMs = validNum(we.WindSpeed);
          rainMm = validNum(we.Now?.Precipitation);
        }
      } catch (e) {
        console.error("CWA obs parse error:", e);
      }
    }

    if (rSun.status === "fulfilled" && rSun.value.ok) {
      try {
        const json = (await rSun.value.json()) as {
          records?: {
            locations?: {
              location?: {
                time?: { Date?: string; SunRiseTime?: string; SunSetTime?: string }[];
              }[];
            };
          };
        };
        const times = json.records?.locations?.location?.[0]?.time ?? [];
        const match = times.find((t) => t.Date === today) ?? times[0];
        if (match?.SunRiseTime) sunrise = match.SunRiseTime;
        if (match?.SunSetTime) sunset = match.SunSetTime;
      } catch {}
    }
  } else {
    console.warn("CWA_API_KEY is not configured in env");
  }

  // 保底：若未設定 CWA Key 或政府 API 擋住機房 IP，自動改用免 Key 的 Open-Meteo 金門天氣
  if (source !== "cwa") {
    try {
      const omUrl =
        "https://api.open-meteo.com/v1/forecast?latitude=24.45&longitude=118.35&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m&daily=sunrise,sunset&wind_speed_unit=ms&timezone=Asia%2FTaipei&forecast_days=1";
      const omRes = await fetch(omUrl, { signal: AbortSignal.timeout(5000) });
      if (omRes.ok) {
        const om = (await omRes.json()) as {
          current?: {
            time?: string;
            temperature_2m?: number;
            relative_humidity_2m?: number;
            precipitation?: number;
            weather_code?: number;
            wind_speed_10m?: number;
          };
          daily?: { sunrise?: string[]; sunset?: string[] };
        };
        if (om.current) {
          source = "open-meteo";
          stationName = "金門即時氣象";
          observedAt = om.current.time ?? null;
          tempC = typeof om.current.temperature_2m === "number" ? Math.round(om.current.temperature_2m * 10) / 10 : null;
          humidity = typeof om.current.relative_humidity_2m === "number" ? Math.round(om.current.relative_humidity_2m) : null;
          windSpeedMs = typeof om.current.wind_speed_10m === "number" ? Math.round(om.current.wind_speed_10m * 10) / 10 : null;
          rainMm = typeof om.current.precipitation === "number" ? om.current.precipitation : null;
          weather = wmoToText(typeof om.current.weather_code === "number" ? om.current.weather_code : null);
          if (om.daily?.sunrise?.[0]) sunrise = om.daily.sunrise[0].slice(11, 16);
          if (om.daily?.sunset?.[0]) sunset = om.daily.sunset[0].slice(11, 16);
        }
      }
    } catch (e) {
      console.error("Open-Meteo fallback failed:", e);
    }
  }

  const timeOfDay = computeTimeOfDay(nowMin, sunrise, sunset);
  const partial = {
    stationName,
    observedAt,
    weather,
    tempC,
    humidity,
    windSpeedMs,
    rainMm,
    sunrise,
    sunset,
    timeOfDay,
    source,
  };
  const dto: KinmenWeatherDto = { ...partial, tip: buildTip(partial) };

  const resp = new Response(JSON.stringify(dto), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": source !== "solar-only" ? "public, max-age=600" : "no-store",
      "Access-Control-Allow-Origin": "*",
    },
  });
  if (cache && source !== "solar-only") {
    c.executionCtx?.waitUntil(cache.put(cacheKey, resp.clone()).catch(() => {}));
  }
  return resp;
});