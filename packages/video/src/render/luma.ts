const W = 160;
let small: OffscreenCanvasRenderingContext2D | undefined;
let read: OffscreenCanvasRenderingContext2D | undefined;

// where a picture has given way by `p`: its dark parts go first and its lights last
export function lumaMask(
  picture: CanvasImageSource & { width: number; height: number },
  p: number,
) {
  const h = Math.max(1, Math.round((W * picture.height) / picture.width));
  small ??= new OffscreenCanvas(W, h).getContext("2d")!;
  read ??= new OffscreenCanvas(W, h).getContext("2d", { willReadFrequently: true })!;
  for (const c of [small, read]) if (c.canvas.height !== h) c.canvas.height = h;
  // made small where the picture is, so only these few pixels are read back
  small.globalCompositeOperation = "copy";
  small.imageSmoothingQuality = "high";
  small.drawImage(picture, 0, 0, W, h);
  read.globalCompositeOperation = "copy";
  read.drawImage(small.canvas, 0, 0);
  const image = read.getImageData(0, 0, W, h);
  const { data } = image;
  const soft = 0.3;
  const front = p * (1 + soft);
  for (let i = 0; i < data.length; i += 4) {
    const light = (data[i]! * 0.3 + data[i + 1]! * 0.59 + data[i + 2]! * 0.11) / 255;
    const t = Math.max(0, Math.min(1, (front - light) / soft));
    data[i + 3] = 255 * t * t * (3 - 2 * t);
  }
  read.putImageData(image, 0, 0);
  return read.canvas;
}
