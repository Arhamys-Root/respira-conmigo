import { existsSync } from "node:fs";
import { resolve } from "node:path";
import sharp, { type Metadata } from "sharp";

const localImage = /^\/catalogo-imagenes\/[a-z0-9-]+\.webp$/;
const widths = [320, 640];
const metadata = new Map<string, Promise<Metadata>>();

export async function catalogImageSizes(src: string) {
  if (!localImage.test(src)) return;
  const file = resolve("public", src.slice(1));
  if (!existsSync(file)) return;

  let pending = metadata.get(file);
  if (!pending) {
    pending = sharp(file).metadata();
    metadata.set(file, pending);
  }
  const { width, height } = await pending;
  if (!width || !height) return;

  return {
    file,
    width,
    height,
    variants: widths.filter((size) => size < width).map((size) => ({
      width: size,
      path: src.replace(/\.webp$/, `-${size}.webp`),
    })),
  };
}
