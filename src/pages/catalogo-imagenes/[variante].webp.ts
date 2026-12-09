import type { APIRoute, GetStaticPaths } from "astro";
import sharp from "sharp";
import { products } from "../../data/catalog";
import { catalogImageSizes } from "../../data/catalog-image-sizes";

export const getStaticPaths = (async () => {
  const sources = [...new Set(products.flatMap(({ images }) => images))];
  const sizes = await Promise.all(sources.map(catalogImageSizes));
  return sizes.flatMap((image) =>
    image?.variants.map(({ path, width }) => ({
      params: { variante: path.slice("/catalogo-imagenes/".length, -".webp".length) },
      props: { file: image.file, width },
    })) ?? [],
  );
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const image = await sharp(props.file).resize({ width: props.width }).webp({ quality: 82 }).toBuffer();
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/webp" },
  });
};
