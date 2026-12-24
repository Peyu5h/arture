import {
  ADTS,
  BlobSource,
  FLAC,
  Input,
  MATROSKA,
  MP3,
  MP4,
  OGG,
  QTFF,
  WAVE,
  WEBM,
} from "mediabunny";

// reads the file by byte range as it is needed, never whole
export function openInput(blob: Blob) {
  return new Input({
    formats: [MP4, QTFF, WEBM, MATROSKA, MP3, WAVE, ADTS, OGG, FLAC],
    source: new BlobSource(blob),
  });
}
