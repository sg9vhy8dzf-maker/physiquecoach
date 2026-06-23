import Image from "next/image";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ProgressPhoto } from "@/lib/types/domain";

export function ProgressPhotoGrid({ photos }: { photos: ProgressPhoto[] }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Progress photos</CardTitle>
        <Badge variant="info">Supabase Storage ready</Badge>
      </CardHeader>
      <CardContent className="grid grid-cols-3 gap-3">
        {photos.map((photo) => (
          <div key={photo.id} className="space-y-2">
            <div className="relative aspect-[3/4] overflow-hidden rounded-2xl">
              <Image
                src={photo.image_url}
                alt={`${photo.pose} progress`}
                fill
                sizes="(max-width: 768px) 33vw, 180px"
                className="object-cover"
              />
            </div>
            <p className="text-center text-xs font-medium uppercase tracking-[0.15em] text-muted-foreground">
              {photo.pose}
            </p>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
