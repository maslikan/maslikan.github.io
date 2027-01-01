import { mkdir, copyFile, writeFile } from "node:fs/promises";

await mkdir("dist", { recursive: true });
await copyFile("index.html", "dist/index.html");
await writeFile("dist/.nojekyll", "");
console.log("Build selesai: dist/index.html");
