export function load(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

// numbered tiles, whole photos, so the agent judges the real framing
export function sheet(pics: readonly HTMLImageElement[], across = 3, size = 340) {
  const [cols, gap] = [Math.min(across, pics.length), 10];
  const canvas = document.createElement("canvas");
  canvas.width = cols * (size + gap) + gap;
  canvas.height = Math.ceil(pics.length / cols) * (size + gap) + gap;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  pics.forEach((img, i) => {
    const x = gap + (i % cols) * (size + gap);
    const y = gap + Math.floor(i / cols) * (size + gap);
    const k = Math.min(size / img.naturalWidth, size / img.naturalHeight);
    const [w, h] = [img.naturalWidth * k, img.naturalHeight * k];
    ctx.drawImage(img, x + (size - w) / 2, y + (size - h) / 2, w, h);
    ctx.fillStyle = "#000000";
    ctx.fillRect(x, y, 40, 40);
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 26px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(String(i + 1), x + 20, y + 21);
  });
  return canvas;
}
