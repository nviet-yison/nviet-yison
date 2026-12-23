import http from "node:http";
import fs from "node:fs";
import path from "node:path";

const PORT = 4321;
const config = JSON.parse(fs.readFileSync("profile/config.json", "utf8"));

function buildSection(mode) {
  const bg = mode === "dark" ? "#0d1117" : "#ffffff";
  const fg = mode === "dark" ? "#e6edf3" : "#1f2328";
  const img = (name, w) => `<img src="/profile/cards/${name}-${mode}.svg" style="width:${w};display:inline-block;vertical-align:top;margin-bottom:8px;" />`;
  const links = config.links.map((l, i) => `<a href="${l.url}" target="_blank" style="width:32%;display:inline-block;">${img(`link-${i}`, "100%")}</a>`).join(" ");
  const projects = config.projects.map((p, i) => `<a href="${p.url}" target="_blank" style="width:100%;display:block;">${img(`project-${i}`, "100%")}</a>`).join("");
  return `
    <div style="background:${bg};color:${fg};padding:24px;border-radius:16px;margin-bottom:32px;max-width:896px;margin-inline:auto;font-family:monospace;">
      <h2 style="margin-top:0;">${mode.toUpperCase()} MODE PREVIEW</h2>
      ${img("header", "100%")}
      ${img("about", "100%")}
      ${img("stack", "100%")}
      <div style="display:flex;justify-content:space-between;gap:2%;">
        ${img("stats", "49%")}
        ${img("languages", "49%")}
      </div>
      ${img("streak", "100%")}
      ${img("projects-header", "100%")}
      ${projects}
      <div style="display:flex;justify-content:space-between;gap:2%;">${links}</div>
      ${img("footer", "100%")}
    </div>
  `;
}

const server = http.createServer((req, res) => {
  if (req.url === "/") {
    res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    res.end(`<!doctype html><html><body style="background:#1c1c24;padding:24px;">${buildSection("dark")}${buildSection("light")}</body></html>`);
    return;
  }
  const filePath = path.join(process.cwd(), req.url.replace(/^\/+/, ""));
  if (fs.existsSync(filePath) && filePath.endsWith(".svg")) {
    res.writeHead(200, { "Content-Type": "image/svg+xml" });
    fs.createReadStream(filePath).pipe(res);
    return;
  }
  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, () => {
  console.log(`Preview running at http://localhost:${PORT}`);
});
