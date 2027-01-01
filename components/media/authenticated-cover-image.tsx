'use client';

import Image, { type ImageProps } from 'next/image';
import { useEffect, useState } from 'react';
import { coverImagePath } from '@/lib/api/media';

interface AuthenticatedCoverImageProps extends Omit<ImageProps, 'src'> {
  storageKey: string;
  fallbackSrc: string;
}

export function AuthenticatedCoverImage({
  storageKey,
  fallbackSrc,
  alt,
  ...rest
}: AuthenticatedCoverImageProps) {
  const [src, setSrc] = useState(fallbackSrc);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    async function load(): Promise<void> {
      try {
        const response = await fetch(coverImagePath(storageKey), {
          credentials: 'include',
        });
        if (!response.ok) {
          return;
        }
        const blob = await response.blob();
        objectUrl = URL.createObjectURL(blob);
        if (!cancelled) {
          setSrc(objectUrl);
        }
      } catch {
        if (!cancelled) {
          setSrc(fallbackSrc);
        }
      }
    }

    void load();

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [storageKey, fallbackSrc]);

  const unoptimized = src.startsWith('blob:');

  return <Image src={src} alt={alt} unoptimized={unoptimized} {...rest} />;
}