import { describe, expect, it } from "vitest";
import { toMono } from "../src/svg-path";

describe("toMono", () => {
  it("keeps a stroked path with its width", () => {
    const body =
      '<path fill="none" stroke="currentColor" stroke-width="1.5" d="M1 1L5 5"/><circle fill="none" stroke="currentColor" stroke-width="1.5" cx="4" cy="4" r="2"/>';
    expect(toMono(body)).toEqual({
      mode: "stroke",
      d: "M1 1L5 5M2 4a2 2 0 1 0 4 0a2 2 0 1 0 -4 0Z",
      width: 1.5,
    });
  });

  it("reads paint from a wrapping group", () => {
    const body =
      '<g fill="none" stroke="currentColor" stroke-width="2"><line x1="0" y1="0" x2="4" y2="4"/><polyline points="1 2 3 4"/></g>';
    expect(toMono(body)?.d).toBe("M0 0L4 4M1 2L3 4");
  });

  it("converts rects, rounded or not", () => {
    expect(toMono('<rect fill="currentColor" x="1" y="2" width="4" height="3"/>')?.d).toBe(
      "M1 2h4v3h-4Z",
    );
  });

  it("refuses colours, transforms and mixed paint", () => {
    expect(toMono('<path fill="#f00" d="M0 0"/>')).toBeNull();
    expect(toMono('<path transform="rotate(4)" fill="currentColor" d="M0 0"/>')).toBeNull();
    expect(
      toMono(
        '<path fill="currentColor" d="M0 0"/><path fill="none" stroke="currentColor" d="M1 1"/>',
      ),
    ).toBeNull();
  });

  it("keeps a path that opens with a relative move where it was drawn", () => {
    const icon =
      '<path fill="currentColor" d="M10 10h2v2z"/><path fill="currentColor" d="m3 4 5 6z"/><path fill="currentColor" d="m-.5.5h2v2z"/>';
    expect(toMono(icon)?.d).toBe("M10 10h2v2zM3 4l5 6zM-.5 .5h2v2z");
  });
});
