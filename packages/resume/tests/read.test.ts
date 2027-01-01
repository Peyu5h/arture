import { describe, expect, it } from "vitest";
import { DESIGNS, fromJson, type Resume, readLines, shown, textOf, toJson } from "../src";
import { SAMPLES, sampleOf } from "../src/samples";
import { linesFrom, pdfOf } from "./kit";

// how much of a resume came back: jobs with their titles, places and points
function kept(was: Resume, now: Resume) {
  const list = (r: Resume) =>
    shown(r).flatMap((s) =>
      s.entries.flatMap((e) => [e.title, e.place, e.from, ...e.points].filter(Boolean)),
    );
  const has = new Set(list(now));
  const all = list(was);
  return all.filter((x) => has.has(x)).length / all.length;
}

describe("reading a resume", () => {
  it.each(DESIGNS)(
    "finds the parts again in a pdf of the design %s",
    async (design) => {
      for (const { slug, resume } of SAMPLES) {
        const was = { ...resume, look: { ...resume.look, design } };
        const { bytes } = await pdfOf(was);
        const now = readLines(await linesFrom(bytes));
        expect(now.person.name, slug).toBe(was.person.name);
        expect(now.person.email, slug).toBe(was.person.email);
        expect(now.person.phone, slug).toBe(was.person.phone);
        expect(kept(was, now), `${slug} in ${design}`).toBeGreaterThan(0.6);
      }
    },
    30_000,
  );

  it("reads what somebody pasted", () => {
    const r = readLines(
      `JANE MILLER
Berlin, Germany | jane@example.com | +49 30 5550 1234 | linkedin.com/in/janem

Professional Summary
Buyer with ten years in furniture.

WORK EXPERIENCE
Head of Purchasing at Oak & Sons Ltd
March 2019 - Present
- Cut costs by 12%
- Lead a team of 4 people
  in two cities
Buyer, Lampenhaus GmbH (2014 – 2019)
* Bought lamps

Education
University of Bremen
BA Business, 2010-2013

Technical Skills
Excel, SAP
Negotiation`.split("\n"),
    );
    expect(r.person).toMatchObject({
      name: "Jane Miller",
      place: "Berlin, Germany",
      phone: "+49 30 5550 1234",
      profile: "linkedin.com/in/janem",
    });
    expect(r.sections.map((s) => s.kind)).toEqual(["summary", "work", "education", "skills"]);
    expect(r.sections[1]!.entries).toMatchObject([
      {
        title: "Head of Purchasing",
        place: "Oak & Sons Ltd",
        from: "March 2019",
        to: "Present",
        points: ["Cut costs by 12%", "Lead a team of 4 people in two cities"],
      },
      {
        title: "Buyer",
        place: "Lampenhaus GmbH",
        from: "2014",
        to: "2019",
        points: ["Bought lamps"],
      },
    ]);
    expect(r.sections[2]!.entries[0]).toMatchObject({
      title: "BA Business",
      place: "University of Bremen",
    });
    expect(r.sections[3]!.groups.map((g) => g.items).join()).toBe("Excel, SAP, Negotiation");
  });

  it("goes to the open format and back", () => {
    const was = sampleOf("nurse")!.resume;
    const now = fromJson(JSON.parse(JSON.stringify(toJson(was))))!;
    // it has an order of its own for the parts
    const lines = (r: Resume) => textOf(r).split("\n").sort();
    expect(lines(now)).toEqual(lines(was));
    expect(fromJson({ hello: 1 })).toBeNull();
    expect(fromJson(was)).toEqual(was);
  });
});
