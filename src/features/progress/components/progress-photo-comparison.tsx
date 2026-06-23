"use client";

import { useMemo, useState } from "react";
import Image from "next/image";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressPhoto } from "@/lib/types/domain";

export function ProgressPhotoComparison({ photos }: { photos: ProgressPhoto[] }) {
  const [sliderValue, setSliderValue] = useState(50);

  const comparison = useMemo(() => {
    const frontPhotos = photos.filter((photo) => photo.pose === "front");
    if (frontPhotos.length < 2) {
      return null;
    }

    const chronological = [...frontPhotos].sort((a, b) => a.created_at.localeCompare(b.created_at));
    return {
      before: chronological[0],
      after: chronological.at(-1) ?? chronological[0]
    };
  }, [photos]);

  if (!comparison) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Before / after comparison</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="relative aspect-[4/5] overflow-hidden rounded-[1.5rem]">
          <Image
            src={comparison.before.image_url}
            alt="Before progress"
            fill
            sizes="(max-width: 768px) 100vw, 420px"
            className="object-cover"
          />
          <div className="absolute inset-0 overflow-hidden" style={{ width: `${sliderValue}%` }}>
            <div className="relative h-full w-full">
              <Image
                src={comparison.after.image_url}
                alt="After progress"
                fill
                sizes="(max-width: 768px) 100vw, 420px"
                className="object-cover"
              />
            </div>
          </div>
          <div
            className="absolute inset-y-0 border-l-2 border-white shadow-[0_0_0_9999px_rgba(255,255,255,0.08)]"
            style={{ left: `${sliderValue}%` }}
          />
          <div className="absolute left-4 top-4 rounded-full bg-black/60 px-3 py-1 text-xs font-semibold text-white">
            Before
          </div>
          <div className="absolute right-4 top-4 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-primary-foreground">
            After
          </div>
        </div>
        <input
          aria-label="Photo comparison slider"
          type="range"
          min="0"
          max="100"
          value={sliderValue}
          onChange={(event) => setSliderValue(Number(event.target.value))}
          className="w-full accent-[hsl(var(--primary))]"
        />
      </CardContent>
    </Card>
  );
}
