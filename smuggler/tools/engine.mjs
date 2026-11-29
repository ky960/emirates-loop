// Loads the game engine straight out of index.html so Node tests use the exact code the page runs.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
const page = readFileSync(fileURLToPath(new URL("../index.html", import.meta.url)), "utf8");
const words = page.match(/<script id="words" type="text\/plain">([\s\S]*?)<\/script>/)[1];
const script = page.match(/<script>\s*\{\s*([\s\S]*?)\nconst \$=id=>/)[1];
const names = ["buildDict", "tokenize", "analyse", "stealth", "makeIndex", "solve", "POOL", "MIN_HIDINGS", "pickDay", "REMOVE"];
export const E = new Function(script + "\nreturn {" + names.join(",") + "};")();
export const DICT = E.buildDict(words);
const core = page.match(/<script id="core" type="text\/plain">([\s\S]*?)<\/script>/)[1];
export const IDX = E.makeIndex(E.buildDict(core));
