import sharp from "sharp";
export async function optimize(bytes: Buffer) {
  if (!bytes.length || bytes.length > 5 * 1024 * 1024)
    throw Error("Invalid image size");
  const source = sharp(bytes, { limitInputPixels: 24000000, failOn: "error" });
  const info = await source.metadata();
  if (!["jpeg", "png", "webp"].includes(info.format) || (info.pages ?? 1) > 1)
    throw Error("Unsupported image");
  const output = await source
    .rotate()
    .resize({
      width: 1600,
      height: 1600,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toBuffer();
  if (output.length > 5 * 1024 * 1024) throw Error("Result too large");
  return output;
}
