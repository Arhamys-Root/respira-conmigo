import Papa from "papaparse";
import imageManifest from "./catalog-images.json";
import { catalogRoot } from "./site-config";

const files = import.meta.glob("./*.csv", {
  eager: true,
  query: "?raw",
  import: "default",
});
const exports = Object.values(files);
if (exports.length !== 1 || typeof exports[0] !== "string") {
  throw new Error("Coloca exactamente un CSV de WooCommerce en src/data.");
}
type Row = Record<string, string>;
const parsed = Papa.parse<Row>(exports[0], {
  header: true,
  skipEmptyLines: "greedy",
});
const required = [
  "ID",
  "Tipo",
  "Nombre",
  "Publicado",
  "Visibilidad en el catálogo",
  "Categorías",
  "Precio normal",
];
const invalidRows = parsed.errors.filter(
  (error) => error.code !== "TooFewFields",
);
if (
  invalidRows.length ||
  required.some((field) => !parsed.meta.fields?.includes(field))
) {
  throw new Error(
    "El CSV no coincide con el formato esperado. " +
      JSON.stringify(invalidRows.slice(0, 5)),
  );
}
const rows = parsed.data;
if (
  rows.some(
    (row) =>
      required.some((field) => row[field] === undefined) ||
      !row.ID ||
      !row.Nombre,
  )
) {
  throw new Error(
    "El CSV contiene filas incompletas en las columnas obligatorias.",
  );
}
export function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}
function plain(value = "") {
  const entities: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    ndash: "–",
    rsquo: "’",
  };
  return value
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<\/(p|li|h[1-6])>|<br\s*\/?>|\\n/gi, "\n")
    .replace(/<[^>]*>|\[\/?et_pb_[^\]]+\]/gi, "")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, entity: string) => {
      if (!entity.startsWith("#")) return entities[entity] ?? whole;
      const code = entity.startsWith("#x")
        ? parseInt(entity.slice(2), 16)
        : Number(entity.slice(1));
      return code >= 0 && code <= 0x10ffff ? String.fromCodePoint(code) : whole;
    })
    .trim();
}
function images(value = "") {
  const localImages: Record<string, string> = imageManifest;
  return value
    .split(/,\s*/)
    .filter((url) =>
      /^https:\/\/(?:www\.)?(?:medicaercanarias|respiraconmigo)\.com\/wp-content\/uploads\//i.test(
        url,
      ),
    )
    .map((url) => localImages[url] ?? url);
}
export const categories = {
  sueno: "Sueño, CPAP y recambios",
  entrenamiento: "Entrenamiento muscular",
  secreciones: "Manejo de secreciones",
  nebulizacion: "Nebulización e inhalación",
  oxigenoterapia: "Oxigenoterapia y medición",
  otros: "Otros dispositivos respiratorios",
};
type Category = keyof typeof categories;
function classify(value: string, name: string): Category {
  const text = normalize(value + " " + name);
  if (/apnea de sueno|cpap/.test(text)) return "sueno";
  if (/entrenamiento muscul|power\s?breathe|ex1/.test(text))
    return "entrenamiento";
  if (/secreciones|asistencia mecanica|shaker/.test(text)) return "secreciones";
  if (/inhal|nebuliz/.test(text)) return "nebulizacion";
  if (/oxigenoterapia|pulsioximet/.test(text)) return "oxigenoterapia";
  return "otros";
}
const isPublished = (row: Row) =>
  row.Publicado === "1" && row["Visibilidad en el catálogo"] === "visible";
function attributes(row: Row, visibleOnly: boolean) {
  return Object.keys(row)
    .filter((key) => key.startsWith("Nombre del atributo ") && row[key])
    .flatMap((key) => {
      const index = key.split(" ").at(-1);
      const value = row[`Valor(es) del atributo ${index}`];
      if (!value || (visibleOnly && row[`Atributo visible ${index}`] === "0"))
        return [];
      return [{ name: row[key], value }];
    });
}
const variations = rows.filter(
  (row) => row.Tipo === "variation" && isPublished(row),
);

const euros = new Intl.NumberFormat("es-ES", {
  style: "currency",
  currency: "EUR",
});

function regularPrice(row: Row) {
  const raw = row["Precio normal"]?.trim();
  if (!raw || !/^\d+(?:[.,]\d{1,2})?$/.test(raw)) return;
  const [whole, fraction = ""] = raw.split(/[.,]/);
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : undefined;
}

function priceLabel(price: number | undefined, variants: { price?: number }[]) {
  if (!variants.length) return price === undefined ? "Consultar precio" : euros.format(price / 100);
  const amounts = variants.flatMap(({ price }) => price === undefined ? [] : [price]);
  if (!amounts.length) return "Consultar precio";
  if (amounts.length !== variants.length) return "Ver precios por variante";
  const min = Math.min(...amounts);
  const max = Math.max(...amounts);
  return min === max ? euros.format(min / 100) : euros.formatRange(min / 100, max / 100);
}

export const products = rows
  .filter((row) => {
    return (
      isPublished(row) &&
      ["simple", "variable"].includes(row.Tipo) &&
      !row["Categorías"]
        .split(/,\s*/)
        .some((category) =>
          /^(Servicios|Cursos|Probióticos)(?:\s*>|$)/i.test(category),
        )
    );
  })
  .map((row) => {
    const name = plain(row.Nombre).replace(/\s+/g, " ");
    const slug =
      normalize(name)
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "") +
      "-" +
      row.ID;
    const variants = variations
      .filter(
        (item) =>
          item.Superior === "id:" + row.ID ||
          (row.SKU && item.Superior === row.SKU),
      )
      .map((item) => {
        const price = regularPrice(item);
        return {
          name: plain(item.Nombre),
          sku: item.SKU,
          attributes: attributes(item, false),
          price,
          priceLabel: priceLabel(price, []),
        };
      });
    return {
      id: row.ID,
      name,
      slug,
      url: catalogRoot + slug + "/",
      sku: row.SKU,
      brand: row.Marcas,
      category: classify(row["Categorías"], name),
      summary: plain(row["Descripción corta"]),
      description: plain(row["Descripción"]),
      images: images(row["Imágenes"]),
      attributes: attributes(row, true),
      variants,
      priceLabel: priceLabel(regularPrice(row), variants),
    };
  })
  .sort((first, second) => first.name.localeCompare(second.name, "es"));
