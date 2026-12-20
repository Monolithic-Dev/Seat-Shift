import { chromium } from "../apps/web/node_modules/@playwright/test/index.mjs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";

const execFileAsync = promisify(execFile);
const root = path.resolve(import.meta.dirname, "..");
const work = path.join(root, "artifacts", "seatshift-video-frames");
const output = path.join(root, "artifacts", "seatshift-demo-silent.mp4");
const ffmpeg = "C:\\Users\\mahakisore\\AppData\\Local\\Temp\\seatshift-video-tools\\node_modules\\ffmpeg-static\\ffmpeg.exe";

const scenes = [
  { duration: 15, number: "01", kicker: "THE MOMENT", title: "A disruption should not become a seating crisis.", body: "One seat is blocked. One guest needs accessible seating. Seat-Shift turns pressure into a controlled repair.", type: "disruption" },
  { duration: 20, number: "02", kicker: "THE PROBLEM", title: "One source of truth for the room.", body: "Replace fragile spreadsheets and manual reshuffling with a structured event workspace.", type: "workspace" },
  { duration: 23, number: "03", kicker: "START WITH THE EVENT", title: "Import the people, the hall, and the rules.", body: "Guests, tables, seats, accessibility, preferences, and parties stay connected.", type: "import" },
  { duration: 20, number: "04", kicker: "PUBLISH WITH CONFIDENCE", title: "Validate before you publish.", body: "Catch overlaps, unusable seats, blocked exits, and capacity issues before the baseline is approved.", type: "validate" },
  { duration: 25, number: "05", kicker: "DESCRIBE THE CHANGE", title: "Turn the disruption into explicit constraints.", body: "The operator describes what changed. Seat-Shift protects the published state and prepares a bounded repair.", type: "change" },
  { duration: 27, number: "06", kicker: "GENERATE OPTIONS", title: "Options, not guesses.", body: "Every option exposes moves, preference penalty, and truthful proof status before it reaches the operator.", type: "options" },
  { duration: 22, number: "07", kicker: "KEEP CONTROL", title: "Review the impact. Commit a new revision.", body: "The operator chooses the trade-off and preserves an auditable before-and-after history.", type: "commit" },
  { duration: 16, number: "08", kicker: "MAKE IT USEFUL", title: "History you can trust.", body: "Return to any revision and export the current plan for the floor team and organiser.", type: "export" },
  { duration: 12, number: "09", kicker: "SEAT-SHIFT", title: "Import. Publish. Repair. Explain.", body: "Better plans for the people in the room, with evidence the team can trust.", type: "closing" },
];

const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const wrap = (value, maxLength) => {
  const words = String(value).split(/\s+/);
  const lines = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > maxLength && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
};
const text = (value, x, y, size, fill = "#f8fafc", weight = 400, anchor = "start") => `<text x="${x}" y="${y}" fill="${fill}" font-family="Arial, Helvetica, sans-serif" font-size="${size}px" font-weight="${weight}" text-anchor="${anchor}">${esc(value)}</text>`;
const rect = (x, y, width, height, fill, radius = 16, stroke = "none", sw = 0) => `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${radius}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
const line = (x1, y1, x2, y2, stroke = "#334155", sw = 2, dash = "") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" ${dash ? `stroke-dasharray="${dash}"` : ""}/>`;
const pill = (label, x, y, fill = "#173b50", color = "#8be4c6", width = 150) => `${rect(x, y, width, 36, fill, 18)}${text(label, x + width / 2, y + 24, 15, color, 700, "middle")}`;

function miniSeats(x, y, highlight = 0, accessible = false) {
  let out = rect(x, y, 440, 250, "#101d31", 20, "#263a57", 2);
  out += text("HALL NORTH · PUBLISHED", x + 24, y + 32, 14, "#7f93b2", 700);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 6; col += 1) {
      const i = row * 6 + col;
      const isHighlight = i === highlight;
      const isAccessible = accessible && i === 12;
      const fill = isHighlight ? "#f4b860" : isAccessible ? "#69d8b0" : "#1d314b";
      out += rect(x + 32 + col * 61, y + 66 + row * 52, 42, 30, fill, 8);
      out += text(`${String.fromCharCode(65 + row)}${col + 1}`, x + 53 + col * 61, y + 86 + row * 52, 11, isHighlight || isAccessible ? "#0b1220" : "#a8b8ce", 700, "middle");
    }
  }
  out += line(x + 30, y + 224, x + 410, y + 224, "#334d6d", 2);
  return out;
}

function visual(scene) {
  const x = 1070;
  let out = "";
  if (scene.type === "disruption") {
    out += miniSeats(x, 290, 7, true);
    out += pill("BLOCKED", x + 285, 560, "#4a252b", "#ffb4a9", 120);
    out += text("B2 unavailable", x + 24, 584, 18, "#ffb4a9", 700);
    out += line(x + 466, 410, 1570, 410, "#f4b860", 3, "8 8");
    out += text("ACCESSIBLE ARRIVAL", 1580, 392, 14, "#69d8b0", 700);
    out += text("G6", 1580, 430, 42, "#f8fafc", 800);
  } else if (scene.type === "workspace" || scene.type === "import") {
    out += rect(x, 260, 690, 450, "#101d31", 22, "#263a57", 2);
    out += rect(x, 260, 690, 62, "#162944", 22);
    out += text("Seat-Shift / Spring Gala", x + 28, 300, 20, "#f8fafc", 700);
    out += pill("DRAFT", x + 520, 274, "#263652", "#a8b8ce", 110);
    out += miniSeats(x + 28, 352, -1, false);
    out += rect(x + 500, 352, 160, 250, "#14243b", 14);
    out += text("EVENT DATA", x + 520, 388, 13, "#7f93b2", 700);
    ["168 guests", "24 tables", "9 rules", "1 draft"].forEach((v, i) => { out += text(v, x + 520, 430 + i * 38, 18, i === 3 ? "#f4b860" : "#d5dfed", 700); });
  } else if (scene.type === "validate") {
    out += rect(x, 270, 690, 430, "#101d31", 22, "#263a57", 2);
    out += text("Baseline validation", x + 28, 316, 24, "#f8fafc", 700);
    const checks = [["Seat overlap", "PASS", "#69d8b0"], ["Exit clearance", "PASS", "#69d8b0"], ["Table capacity", "PASS", "#69d8b0"], ["Accessible route", "PASS", "#69d8b0"]];
    checks.forEach((item, i) => { const yy = 370 + i * 62; out += rect(x + 28, yy - 27, 634, 44, "#14243b", 10); out += text(item[0], x + 48, yy, 17, "#d5dfed", 600); out += text(item[1], x + 625, yy, 15, item[2], 800, "end"); });
    out += pill("PUBLISH BASELINE", x + 420, 650, "#af7632", "#fff3dc", 210);
  } else if (scene.type === "change") {
    out += rect(x, 260, 690, 430, "#101d31", 22, "#263a57", 2);
    out += text("Describe disruption", x + 28, 308, 24, "#f8fafc", 700);
    out += rect(x + 28, 344, 634, 58, "#172a45", 10); out += text("Blocked seat", x + 50, 370, 13, "#7f93b2", 600); out += text("B2", x + 50, 391, 18, "#ffb4a9", 700); out += text("×", x + 632, 380, 24, "#ffb4a9", 700, "middle");
    out += rect(x + 28, 420, 634, 58, "#172a45", 10); out += text("Incoming guest", x + 50, 446, 13, "#7f93b2", 600); out += text("G6 · accessibility required", x + 50, 467, 18, "#69d8b0", 700);
    out += rect(x + 28, 510, 634, 84, "#172a45", 10); out += text("Hard rules remain protected", x + 50, 546, 18, "#f4b860", 700); out += text("LOCK · capacity · usable seats · accessibility", x + 50, 574, 15, "#a8b8ce", 500);
    out += pill("FIND REPAIRS", x + 432, 626, "#2d806e", "#edfff9", 190);
  } else if (scene.type === "options") {
    out += text("Verified repair frontier", x, 274, 24, "#f8fafc", 700);
    [["OPTION A", "1 move", "P = 5", "FEASIBLE", "#f4b860"], ["OPTION B", "2 moves", "P = 0", "OPTIMAL", "#69d8b0"], ["OPTION C", "3 moves", "P = 0", "FEASIBLE", "#8aa8ff"]].forEach((item, i) => { const yy = 312 + i * 126; out += rect(x, yy, 690, 98, "#101d31", 16, "#263a57", 2); out += text(item[0], x + 24, yy + 30, 14, "#7f93b2", 700); out += text(item[1], x + 24, yy + 68, 23, "#f8fafc", 800); out += text(item[2], x + 180, yy + 68, 23, item[4], 800); out += pill(item[3], x + 480, yy + 31, "#173b50", item[4], 160); });
    out += text("Independent verifier: PASS", x + 24, 690, 16, "#69d8b0", 700);
  } else if (scene.type === "commit") {
    out += rect(x, 260, 690, 430, "#101d31", 22, "#263a57", 2);
    out += text("Review before commit", x + 28, 306, 24, "#f8fafc", 700);
    out += text("BEFORE", x + 45, 352, 13, "#7f93b2", 700); out += text("AFTER", x + 365, 352, 13, "#69d8b0", 700);
    out += miniSeats(x + 28, 374, 7, false); out += miniSeats(x + 350, 374, 12, true);
    out += text("Revision 2", x + 28, 668, 18, "#f4b860", 700); out += pill("COMMIT", x + 520, 638, "#2d806e", "#edfff9", 120);
  } else if (scene.type === "export") {
    out += rect(x, 270, 690, 420, "#101d31", 22, "#263a57", 2);
    out += text("Revision history", x + 28, 318, 24, "#f8fafc", 700);
    [["Revision 2", "Just now", "CURRENT"], ["Revision 1", "12:42 PM", "BASELINE"], ["Draft", "12:11 PM", "ARCHIVED"]].forEach((item, i) => { const yy = 370 + i * 70; out += rect(x + 28, yy - 24, 634, 48, i === 0 ? "#193b4a" : "#14243b", 10); out += text(item[0], x + 50, yy + 6, 17, "#d5dfed", 700); out += text(item[1], x + 320, yy + 6, 15, "#8da2bf", 500); out += text(item[2], x + 620, yy + 6, 13, i === 0 ? "#69d8b0" : "#7f93b2", 700, "end"); });
    out += pill("EXPORT JSON", x + 28, 620, "#af7632", "#fff3dc", 170); out += pill("EXPORT CSV", x + 220, 620, "#173b50", "#8be4c6", 170);
  } else if (scene.type === "closing") {
    out += rect(x + 40, 280, 610, 350, "#101d31", 24, "#2d806e", 3);
    out += text("SEAT", x + 345, 390, 72, "#f8fafc", 800, "middle");
    out += text("SHIFT", x + 345, 468, 72, "#f4b860", 800, "middle");
    out += line(x + 130, 535, x + 560, 535, "#2d806e", 3);
    out += text("Import · Publish · Repair · Explain", x + 345, 580, 22, "#69d8b0", 700, "middle");
  }
  return out;
}

function svgFor(scene, index) {
  const progress = (index / (scenes.length - 1)) * 100;
  const bodyLines = wrap(scene.body, 62);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#08111f"/><stop offset="1" stop-color="#102a3d"/></linearGradient><radialGradient id="glow" cx="80%" cy="30%"><stop offset="0" stop-color="#1a5e69" stop-opacity=".45"/><stop offset="1" stop-color="#08111f" stop-opacity="0"/></radialGradient></defs>
  <rect width="1920" height="1080" fill="url(#bg)"/><rect width="1920" height="1080" fill="url(#glow)"/>
  ${text("SEAT-SHIFT", 92, 86, 23, "#f4b860", 800)}${text("SILENT DEMO · ADD YOUR VOICE", 1828, 86, 15, "#7f93b2", 700, "end")}
  ${text(scene.kicker, 92, 230, 16, "#69d8b0", 800)}${text(scene.number, 1828, 230, 18, "#7f93b2", 700, "end")}
  ${text(scene.title, 92, 320, scene.title.length > 47 ? 44 : 52, "#f8fafc", 800)}
  ${bodyLines.map((lineText, lineIndex) => text(lineText, 92, 410 + lineIndex * 34, 23, "#b8c7d9", 400)).join("")}
  ${visual(scene)}
  ${rect(92, 890, 1736, 2, "#29435b", 1)}${rect(92, 890, 1736 * (progress / 100), 2, "#f4b860", 1)}
  ${text("WHEN PLANS CHANGE, MOVE FEWER PEOPLE.", 92, 944, 14, "#7f93b2", 700)}${text(`${String(scene.duration).padStart(2, "0")}s`, 1828, 944, 14, "#7f93b2", 700, "end")}
  </svg>`;
}

async function main() {
  await rm(work, { recursive: true, force: true });
  await mkdir(work, { recursive: true });
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 });
  for (const [index, scene] of scenes.entries()) {
    await page.setContent(svgFor(scene, index));
    await page.screenshot({ path: path.join(work, `scene-${String(index + 1).padStart(2, "0")}.png`) });
  }
  await browser.close();
  const concat = scenes.map((scene, index) => `file '${path.join(work, `scene-${String(index + 1).padStart(2, "0")}.png`).replaceAll("'", "'\\''")}'\nduration ${scene.duration}`).join("\n") + `\nfile '${path.join(work, `scene-${String(scenes.length).padStart(2, "0")}.png`).replaceAll("'", "'\\''")}'\n`;
  const list = path.join(work, "concat.txt");
  await writeFile(list, concat, "utf8");
  await mkdir(path.dirname(output), { recursive: true });
  await execFileAsync(ffmpeg, ["-y", "-f", "concat", "-safe", "0", "-i", list, "-t", "180", "-vf", "scale=1920:1080:flags=lanczos,format=yuv420p", "-r", "30", "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-movflags", "+faststart", output], { windowsHide: true, maxBuffer: 10 * 1024 * 1024 });
  const { stdout } = await execFileAsync(ffmpeg, ["-i", output], { windowsHide: true, maxBuffer: 2 * 1024 * 1024 }).catch((error) => ({ stdout: `${error.stdout || ""}\n${error.stderr || ""}` }));
  console.log(`Created ${output}`);
  console.log(stdout.match(/Duration: [^,]+/)?.[0] || "Duration metadata unavailable");
}

await main();
