// finished video projects to start from. the list comes from packages/video/src/library; the
// row stays away while it is empty
export type VideoTemplate = {
  slug: string;
  title: string;
  w: number;
  h: number;
  seconds: number;
  thumbnail: string;
  tags: readonly string[];
};
export const VIDEO_TEMPLATES: readonly VideoTemplate[] = [];
