import { useState } from "react";
import type { BirdDto } from "@kinmen/shared";
import { mediaUrl } from "../../api/client";

export default function BirdMedia({ bird }: { bird: BirdDto }) {
  const [imgOk, setImgOk] = useState(true);
  const [audioOk, setAudioOk] = useState(true);
  const img = mediaUrl(bird.imageKey);
  const audio = mediaUrl(bird.audioKey);

  return (
    <div className="mt-3 space-y-3">
      {img && imgOk && (
        <figure>
          <img src={img} alt={bird.nameZh} loading="lazy" onError={() => setImgOk(false)} className="h-56 w-full rounded-lg object-cover object-[50%_20%]" />
          {bird.imageCredit && <figcaption className="mt-1 text-[10px] text-slate-500">{bird.imageCredit}</figcaption>}
        </figure>
      )}
      {audio && audioOk && (
        <div>
          <audio controls preload="none" src={audio} onError={() => setAudioOk(false)} className="h-9 w-full" />
          {bird.audioCredit && <p className="mt-1 text-[10px] text-slate-500">{bird.audioCredit}</p>}
        </div>
      )}
    </div>
  );
}