import { readFile, writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const source = resolve("src/catalog.json");
const target = resolve("public/emochi/catalog.json");
const characters = JSON.parse(await readFile(source, "utf8"));

if (!Array.isArray(characters) || characters.length === 0) {
  throw new Error("src/catalog.json debe contener una lista de personajes.");
}
const ids = characters.map((character) => character.id);
if (ids.some((id) => !id) || new Set(ids).size !== ids.length) {
  throw new Error("El catálogo contiene identificadores vacíos o duplicados.");
}
await mkdir(dirname(target), { recursive: true });
await writeFile(target, JSON.stringify(characters, null, 2) + "\n", "utf8");
console.log(`Emochi: catálogo sincronizado con ${characters.length} personajes.`);
