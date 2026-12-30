import { AudioSampleSink, EncodedPacketSink, type VideoSample, VideoSampleSink } from "mediabunny";
import type { FrameSource } from "./frames";
import { openInput } from "./input";
import type { Pcm, PcmSource } from "./pcm";

export type BlobOf = (assetId: string) => Promise<Blob | undefined>;
type Input = ReturnType<typeof openInput>;

// larger pictures are scaled down as they are decoded; a 4K frame alone is 33 MB
const MAX_SIDE = 2560;
const MAX_IMAGES = 8;

// open files of one project, shared by playback, thumbnails and waveforms
export class MediaPool {
  private files = new Map<string, Promise<Input>>();
  private images = new Map<string, { bitmap: ImageBitmap | null; done: Promise<void> }>();

  constructor(
    private blobOf: BlobOf,
    private onImage: () => void = () => {},
  ) {}

  private async blob(id: string) {
    const blob = await this.blobOf(id);
    if (!blob) throw new Error("The file is not on this device");
    return blob;
  }

  private file(id: string) {
    let f = this.files.get(id);
    if (!f) {
      f = this.blob(id).then(openInput);
      this.files.set(id, f);
      // a missing file may be imported again later
      f.catch(() => this.files.delete(id));
    }
    return f;
  }

  async videoTrack(id: string) {
    const t = await (await this.file(id)).getPrimaryVideoTrack();
    if (!t) throw new Error("The file has no picture");
    return t;
  }

  frames(id: string): FrameSource<VideoSample> {
    const pool = this;
    let keys: EncodedPacketSink | undefined;
    return {
      async *samples(from) {
        yield* new VideoSampleSink(await pool.videoTrack(id)).samples(from);
      },
      async keyBefore(t) {
        keys ??= new EncodedPacketSink(await pool.videoTrack(id));
        return (await keys.getKeyPacket(t, { metadataOnly: true }))?.timestamp ?? null;
      },
    };
  }

  async hasSound(id: string) {
    const t = await (await this.file(id)).getPrimaryAudioTrack();
    return !!t && (await t.canDecode());
  }

  sound(id: string): PcmSource {
    const pool = this;
    return async function* (from: number, to?: number): AsyncGenerator<Pcm> {
      const track = await (await pool.file(id)).getPrimaryAudioTrack();
      if (!track) return;
      for await (const s of new AudioSampleSink(track).samples(from, to)) {
        const plane = (planeIndex: number) => {
          const out = new Float32Array(s.numberOfFrames);
          s.copyTo(out, { planeIndex, format: "f32-planar" });
          return out;
        };
        const left = plane(0);
        const right = s.numberOfChannels > 1 ? plane(1) : left;
        // surround: the centre holds the voices, so it must not be lost
        if (s.numberOfChannels > 2) {
          const centre = plane(2);
          for (let i = 0; i < centre.length; i++) {
            left[i]! += centre[i]! * Math.SQRT1_2;
            right[i]! += centre[i]! * Math.SQRT1_2;
          }
        }
        const pcm: Pcm = { timestamp: s.timestamp, rate: s.sampleRate, planes: [left, right] };
        s.close();
        yield pcm;
      }
    };
  }

  // the decoded picture if it is here; otherwise it is fetched and onImage runs later
  image(id: string) {
    void this.loadImage(id);
    const hit = this.images.get(id)!;
    this.images.delete(id);
    this.images.set(id, hit);
    return hit.bitmap;
  }

  loadImage(id: string) {
    let entry = this.images.get(id);
    if (!entry) {
      const fresh = { bitmap: null as ImageBitmap | null, done: Promise.resolve() };
      fresh.done = this.decodeImage(id).then((bitmap) => {
        if (this.images.get(id) !== fresh) return bitmap?.close();
        fresh.bitmap = bitmap;
        this.trimImages();
        this.onImage();
      });
      this.images.set(id, fresh);
      entry = fresh;
    }
    return entry.done;
  }

  async smallImage(id: string, height: number) {
    return createImageBitmap(await this.blob(id), { resizeHeight: height, resizeQuality: "high" });
  }

  private async decodeImage(id: string) {
    try {
      const full = await createImageBitmap(await this.blob(id));
      const k = MAX_SIDE / Math.max(full.width, full.height);
      if (k >= 1) return full;
      const small = await createImageBitmap(full, {
        resizeWidth: Math.round(full.width * k),
        resizeQuality: "high",
      });
      full.close();
      return small;
    } catch {
      return null;
    }
  }

  private trimImages() {
    for (const [id, { bitmap }] of this.images) {
      if (this.images.size <= MAX_IMAGES) return;
      if (!bitmap) continue;
      bitmap.close();
      this.images.delete(id);
    }
  }

  // forgets an open file, after it was replaced or removed
  drop(id: string) {
    void this.files.get(id)?.then((f) => f.dispose());
    this.files.delete(id);
    this.images.get(id)?.bitmap?.close();
    this.images.delete(id);
  }

  close() {
    for (const id of [...this.files.keys(), ...this.images.keys()]) this.drop(id);
  }
}
