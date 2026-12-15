// Character test sheet for the detective card (no Remotion needed): front poses, expressions and side views.
//   node templates/scripts/detective_sheet.mjs <path/to/detective.ts> out/detective_sheet.png
// Needs Node 22.6+ (type stripping) and Playwright (`require('playwright')`; NODE_PATH=$(npm root -g) if global).
import { readFileSync, writeFileSync, mkdtempSync } from "node:fs";
import { stripTypeScriptTypes, createRequire } from "node:module";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
const [src = "templates/bridge/detective.ts", out = "detective_sheet.png"] = process.argv.slice(2);
const js = stripTypeScriptTypes(readFileSync(src, "utf8").replace(/^import type.*$/m, "")).replace(/^export /gm, "");
const cells = `[
 ["F",{expr:"neutral",magnifier:"l"}],["F",{expr:"happy",armR:ARMS.waveR}],["F",{expr:"shocked",armL:ARMS.shrugL,armR:ARMS.shrugR}],
 ["F",{expr:"thinking",armR:ARMS.chinR}],["F",{expr:"smug",armR:ARMS.pointR}],["F",{expr:"sad"}],["F",{expr:"neutral",blink:true,armR:ARMS.hipR}],
 ["F",{expr:"neutral",light:-2.1,walk:0.25}],["S",{magnifier:true}],["S",{walk:0.25,expr:"happy"}],["S",{walk:0.75,expr:"shocked"}]]`;
const html = `<html><body style="margin:0"><canvas id=c width=3300 height=640></canvas><script type=module>
${js}
const c=document.getElementById("c"),g=c.getContext("2d");g.fillStyle="#bcd7ef";g.fillRect(0,0,3300,640);
${cells}.forEach(([v,o],i)=>{const cv=document.createElement("canvas");cv.width=600;cv.height=1000;const p={g:cv.getContext("2d")};
 v==="F"?detectiveFront(p,o):detectiveSide(p,o);g.drawImage(cv,i*300,10,300,500);
 g.fillStyle="#1b1b1f";g.font="bold 22px sans-serif";g.fillText((v==="F"?"front ":"side ")+(o.expr||"neutral")+(o.blink?" blink":"")+(o.walk!==undefined?" walk":""),i*300+14,560);});
window.done=1;</script></body></html>`;
const dir = mkdtempSync(join(tmpdir(), "detsheet-")), page = join(dir, "sheet.html");
writeFileSync(page, html);
const require = createRequire(import.meta.url);
const { chromium } = require("playwright");
const b = await chromium.launch(), pg = await b.newPage({ viewport: { width: 3300, height: 600 } });
pg.on("pageerror", (e) => console.error("page error:", e.message));
await pg.goto("file://" + page); await pg.waitForFunction("window.done", null, { timeout: 15000 });
await pg.screenshot({ path: resolve(out) }); await b.close();
console.log("wrote", resolve(out));
