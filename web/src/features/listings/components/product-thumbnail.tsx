"use client";

import { ImageOff } from "lucide-react";
import { useState } from "react";

export function ProductThumbnail({
  photoUrl,
  title,
  className = "",
}: {
  photoUrl: string | null;
  title: string;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const thumbUrl = photoUrl
    ? photoUrl.includes("variant=")
      ? photoUrl
      : photoUrl + (photoUrl.includes("?") ? "&" : "?") + "variant=thumb"
    : null;

  return (
    <span className={"product-thumbnail " + className}>
      {thumbUrl && failedUrl !== photoUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- Miniaturas WebP optimizadas con renderizado inmediato al cambiar de pestaña.
        <img
          src={thumbUrl}
          alt={title}
          width={144}
          height={144}
          loading="eager"
          decoding="auto"
          fetchPriority="high"
          onError={() => setFailedUrl(photoUrl)}
        />
      ) : (
        <span className="product-thumbnail-fallback">
          <ImageOff aria-hidden="true" size={22} strokeWidth={1.6} />
          <span>Sin foto</span>
        </span>
      )}
    </span>
  );
}
