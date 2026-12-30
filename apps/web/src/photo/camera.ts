import type { Box, Size, Spot } from "@arture/photo";

const [LEAST, MOST] = [0.02, 32];
const ROOM = 40;

// how the picture is looked at: its corner in px of the picture, and px of the page to one of it
export class Camera {
  x = 0;
  y = 0;
  zoom = 1;
  // of the window it is seen through
  w = 0;
  h = 0;
  // stays fitted while panels open and close, until somebody zooms or pans
  fitted = true;
  constructor(private changed: () => void) {}

  resize(w: number, h: number, size: Size) {
    if (w === this.w && h === this.h) return;
    const [dx, dy] = [(w - this.w) / 2 / this.zoom, (h - this.h) / 2 / this.zoom];
    [this.w, this.h] = [w, h];
    if (this.fitted) return this.fit(size);
    this.x -= dx;
    this.y -= dy;
    this.changed();
  }
  fit(size: Size, most = 1) {
    const room = Math.min(ROOM, this.w * 0.06);
    const k = Math.min((this.w - room * 2) / size.w, (this.h - room * 2) / size.h, most);
    this.look({ x: 0, y: 0, ...size }, Math.max(LEAST, k));
    this.fitted = true;
  }
  private look(b: Box, zoom: number) {
    this.zoom = zoom;
    this.x = b.x + b.w / 2 - this.w / 2 / zoom;
    this.y = b.y + b.h / 2 - this.h / 2 / zoom;
    this.changed();
  }
  // what is under this point of the window stays there
  zoomTo(zoom: number, at: Spot = { x: this.w / 2, y: this.h / 2 }) {
    const p = this.toPicture(at);
    this.zoom = Math.min(MOST, Math.max(LEAST, zoom));
    this.x = p.x - at.x / this.zoom;
    this.y = p.y - at.y / this.zoom;
    this.fitted = false;
    this.changed();
  }
  pan(dx: number, dy: number) {
    this.x -= dx / this.zoom;
    this.y -= dy / this.zoom;
    this.fitted = false;
    this.changed();
  }
  toPicture = ({ x, y }: Spot): Spot => ({ x: x / this.zoom + this.x, y: y / this.zoom + this.y });
  toWindow = ({ x, y }: Spot): Spot => ({
    x: (x - this.x) * this.zoom,
    y: (y - this.y) * this.zoom,
  });
}
