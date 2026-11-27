import { useEffect, useState } from "react";
import { fetchAdminPhoto } from "../../api/client";

export default function PhotoThumb({ token, photoKey }: { token: string; photoKey: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;
    fetchAdminPhoto(token, photoKey)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [token, photoKey]);

  if (failed) return <p className="mt-1 text-xs text-slate-500">（照片載入失敗）</p>;
  if (!url) return <p className="mt-1 text-xs text-slate-500">載入照片…</p>;
  return <img src={url} alt="回報照片" className="mt-2 max-h-48 rounded-lg" />;
}