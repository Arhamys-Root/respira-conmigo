import { pages } from "../data/editorial-pages";
import { resources } from "../data/resource-articles";
import { products } from "../data/catalog";
import { catalogRoot, origin } from "../data/site-config";
export function GET() {
  const paths = [
    "/",
    "/contacto/",
    "/preguntas-frecuentes/",
    catalogRoot,
    ...resources.map((article) => "/recursos/" + article.slug + "/"),
    ...pages.map((page) => "/" + page.slug + "/"),
    ...products.map((product) => product.url),
  ];
  const entries = paths
    .map((path) => "<url><loc>" + new URL(path, origin).href + "</loc></url>")
    .join("");
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      entries +
      "</urlset>",
    {
      headers: { "Content-Type": "application/xml; charset=utf-8" },
    },
  );
}
