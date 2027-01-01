import { describe, expect, it } from "vitest";
import {
  checks,
  invented,
  LOOK,
  matchJob,
  newEntry,
  newSection,
  Person,
  type Resume,
} from "../src";
import { SAMPLES, sampleOf } from "../src/samples";

const now = new Date(2027, 0, 1);
const one = (entries: Parameters<typeof newEntry>[0][], person = {}): Resume => ({
  person: Person.parse({ name: "A", email: "a@b.co", phone: "1", ...person }),
  sections: [newSection("work", { entries: entries.map(newEntry) })],
  look: LOOK,
});
const said = (r: Resume, pages = 1) => checks(r, pages, now).map((c) => c.text);

describe("what to look at again", () => {
  it("has nothing that must be put right in the samples", () => {
    for (const { slug, resume } of SAMPLES)
      expect(
        checks(resume, 1, now).filter((c) => c.must),
        slug,
      ).toEqual([]);
  });

  it("asks for what people need to answer", () => {
    const r = one([], { name: "", email: "a@b" });
    expect(said(r)).toEqual([
      "Your name is missing",
      "The email address does not look complete",
      "Add a job, a school or a project",
    ]);
  });

  it("names a weak beginning, a word that says nothing and a job that ends before it begins", () => {
    const r = one([
      {
        title: "Clerk",
        from: "2021",
        to: "2019",
        points: [
          "Responsible for the post",
          "Team player in the office",
          "Sorted 40 letters a day",
        ],
      },
    ]);
    const all = said(r);
    expect(all[0]).toBe("Clerk ends before it begins");
    expect(all).toContain('Begin with what you did, not with "Responsible for"');
    expect(all.join()).toContain('"Team player" says little');
  });

  it("sees a year without work, and none where jobs touch or overlap", () => {
    const job = (title: string, from: string, to: string) => ({
      title,
      from,
      to,
      points: ["Did 1 thing"],
    });
    expect(
      said(one([job("New", "Jun 2024", "Present"), job("Old", "2018", "Mar 2022")])).join(),
    ).toContain("About 2 years before New");
    expect(said(one([job("New", "Jan 2022", "Present"), job("Old", "2018", "2021")]))).toEqual([]);
  });
});

describe("a job next to a resume", () => {
  const ad = `Data Analyst at Northwind.
You will build dashboards in Tableau and write SQL every day. Strong SQL is a must.
You know A/B tests, dbt and stakeholder management. Experience with dbt is a plus.
Good stakeholder management matters to us.`;
  it("says which of its words the resume has", () => {
    const all = matchJob(sampleOf("data-analyst")!.resume, ad);
    const has = (w: string) => all.find((m) => m.word.toLowerCase() === w)?.has;
    expect(has("sql")).toBe(true);
    expect(has("tableau")).toBe(true);
    expect(has("dbt")).toBe(false);
    expect(has("stakeholder management")).toBe(false);
    const two = matchJob(sampleOf("project-manager")!.resume, "You plan in MS Project here.");
    expect(two.find((m) => m.word === "MS Project")?.has).toBe(true);
    expect(all.some((m) => ["strong", "experience", "you"].includes(m.word.toLowerCase()))).toBe(
      false,
    );
  });
});

describe("what a rewrite may not do", () => {
  const was = "Responsible for sales reports at Tidewater Foods, used by 12 people";
  it("lets through other words for the same thing", () => {
    expect(
      invented("Wrote the sales reports that 12 people at Tidewater Foods rely on", [was]),
    ).toEqual([]);
  });
  it("finds numbers and names that were not there", () => {
    expect(
      invented("Wrote sales reports in Tableau for 12 people and raised revenue by 30%", [was]),
    ).toEqual(["30", "Tableau"]);
  });
  it("takes what the person said themselves", () => {
    expect(invented("Wrote reports in Tableau", [was, "we used tableau"])).toEqual([]);
  });
});
