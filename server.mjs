import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL(".", import.meta.url));
const port = 4173;

const mimeTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8"
};

function resolvePath(urlPath) {
  const safePath = normalize(decodeURIComponent(urlPath)).replace(/^(\.\.[/\\])+/, "");
  let absolutePath = join(root, safePath === "/" ? "index.HTML" : safePath);
  if (existsSync(absolutePath) && statSync(absolutePath).isDirectory()) {
    absolutePath = join(absolutePath, "index.HTML");
  }
  return absolutePath;
}

createServer((req, res) => {
  const absolutePath = resolvePath(req.url ?? "/");

  if (!existsSync(absolutePath) || statSync(absolutePath).isDirectory()) {
    res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
    res.end("Not found");
    return;
  }

  const extension = extname(absolutePath).toLowerCase();
  res.writeHead(200, { "content-type": mimeTypes[extension] ?? "application/octet-stream" });
  createReadStream(absolutePath).pipe(res);
}).listen(port, () => {
  console.log(`Monochord Atlas running at http://localhost:${port}`);
});
