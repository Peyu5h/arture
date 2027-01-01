import type { Look } from "../looks";
import * as clients from "./clients";
import * as life from "./life";
import * as people from "./people";
import * as study from "./study";
import * as work from "./work";

// by the ids of the library
export const PAGES: Record<string, string> = { ...work, ...people, ...clients, ...study, ...life };

// pictures over some of them, by the names of the samples and how far down to look
export const COVERS: Record<string, [name: string, y: number]> = {
  trip: ["boats", 0.6],
  event: ["tent", 0.75],
  recipe: ["kitchen", 0.55],
  press: ["pier", 0.4],
  onboarding: ["window", 0.45],
  journal: ["forest", 0.6],
  lesson: ["fjord", 0.7],
};

// how they are set; those that are only worked with stay plain
export const LOOK_OF: Record<string, Look> = {
  brief: "report",
  goals: "report",
  report: "report",
  lesson: "report",
  job: "loud",
  event: "loud",
  release: "loud",
  onboarding: "warm",
  casestudy: "warm",
  recipe: "warm",
  newsletter: "warm",
  cover: "editorial",
  proposal: "editorial",
  press: "editorial",
  reading: "editorial",
  trip: "editorial",
  resume: "formal",
  letter: "formal",
  sorry: "formal",
  essay: "formal",
  invitation: "formal",
  lecture: "typed",
  moving: "typed",
};
