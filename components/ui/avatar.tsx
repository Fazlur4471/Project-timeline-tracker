import Image from "next/image";

import { cn } from "@/lib/utils";

export function Avatar({
  src,
  alt,
  fallback,
  className
}: {
  src?: string | null;
  alt: string;
  fallback: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-accent text-xs font-semibold text-accent-foreground",
        className,
      )}
    >
      {src ? <Image src={src} alt={alt} fill className="object-cover" /> : fallback.slice(0, 2).toUpperCase()}
    </div>
  );
}
