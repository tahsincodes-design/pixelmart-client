"use client";

import Image from "next/image";
import { useState } from "react";
import { CircleUserRound } from "lucide-react";
import { cn } from "@/lib/utils";

type ProfileAvatarProps = {
  image: string | null | undefined;
  name: string;
  className: string;
};

export function ProfileAvatar({ image, name, className }: ProfileAvatarProps) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join("");

  return (
    <span
      aria-hidden="true"
      className={cn(
        "relative flex shrink-0 items-center justify-center overflow-hidden border-2 border-[#102235] bg-raised font-heading font-semibold text-foreground",
        className,
      )}
    >
      {image && image !== failedImage ? (
        <Image
          src={image}
          alt=""
          fill
          unoptimized
          sizes="56px"
          className="object-cover"
          onError={() => setFailedImage(image)}
        />
      ) : (
        initials || <CircleUserRound className="size-6" />
      )}
    </span>
  );
}
