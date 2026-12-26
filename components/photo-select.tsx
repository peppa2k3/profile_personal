"use client";
import Image from "next/image";
import { useState } from "react";
import type { Photo } from "@/lib/media";
export default function PhotoSelect({
  name,
  current,
  photos,
}: {
  name: "avatar" | "cover";
  current?: string | null;
  photos: Photo[];
}) {
  const [id, setId] = useState(current ?? "");
  return (
    <label>
      {name === "avatar" ? "Ảnh đại diện" : "Ảnh bìa"}
      <select name={name} value={id} onChange={(e) => setId(e.target.value)}>
        <option value="">Không dùng ảnh</option>
        {photos.map((image) => (
          <option key={image.id} value={image.id}>
            {image.label}
          </option>
        ))}
      </select>
      {id && (
        <Image
          className="preview"
          unoptimized
          src={"/admin/media/" + id}
          alt="Ảnh đang chọn"
          width={160}
          height={100}
        />
      )}
    </label>
  );
}
