const { chromium } = require("@playwright/test");
const fs = require("fs");
(async () => {
  const b = await chromium.launch({ executablePath: "/opt/pw-browsers/chromium" });
  const p = await b.newPage({ viewport: { width: 1080, height: 757 } });
  const img = fs
    .readFileSync("/root/.claude/uploads/54cc9e7e-d8f0-5904-86c7-4b30d74e2676/324ab6f0-image.png")
    .toString("base64");
  const svg = fs.readFileSync(process.argv[2], "utf8");
  await p.setContent(
    `<body style="margin:0;position:relative"><img src="data:image/png;base64,${img}" style="position:absolute;left:0;top:0"><div style="position:absolute;left:0;top:0">${svg}</div></body>`,
  );
  await p.screenshot({ path: process.argv[3] });
  await b.close();
})();
