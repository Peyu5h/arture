import { FileText } from "lucide-react";
import { Jazz } from "../jazz";
import type { Stage } from "../script";
import type { Flow, Show } from "./flow";

const TITLE = "Jazz night, planning call";
const TEXT =
  "The hall is ours from 6 pm. The quartet needs forty minutes to set up, so doors open at 8:30 and the first set starts at 9.";
const RAW =
  "ok so hall from 6, quartet says 40 min to set up?? doors 830, first set 9. mia does posters, forty of them, by thu. sam to book the sound desk (fri). theo tickets today pls";
const JOBS = [
  ["Print forty posters", "Mia, Thursday"],
  ["Book the sound desk", "Sam, Friday"],
  ["Put the tickets online", "Theo, today"],
];

function Art() {
  return (
    <div className="flow-room">
      <article data-s="doc" className="flow-doc">
        <p data-s="raw" className="flow-raw" style={{ opacity: 0 }}>
          {RAW}
        </p>
        <p data-s="heading" className="min-h-[1.2em] font-display text-3xl leading-tight">
          {TITLE}
        </p>
        <p data-s="text" className="mt-3 min-h-[6em] leading-relaxed md:min-h-[4.5em]">
          {TEXT}
        </p>
        <div className="mt-4 flex gap-5">
          <div className="min-w-0 flex-1">
            <p data-s="who" className="font-medium text-sm">
              Who does what
            </p>
            <ul className="mt-2 space-y-2">
              {JOBS.map(([job, by], i) => (
                <li key={job} data-s={`job-${i}`} className="flex items-start gap-2">
                  <span className="mt-0.5 size-3.5 shrink-0 rounded-xs border border-[#1b1a17]/40" />
                  <span>
                    {job}
                    <span className="block text-[#6d675c]">{by}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div data-s="poster" className="w-[34%] shrink-0">
            <Jazz className="w-full" />
          </div>
        </div>
      </article>
    </div>
  );
}

async function play(s: Stage, show: Show) {
  s.hide("doc", "who", "poster", "agent", "you");
  s.set(s.all("job-"), { opacity: 0 });
  s.el("heading")!.textContent = "";
  s.el("text")!.textContent = "";
  show({ mood: "looking", say: "Reading the call notes", step: 0 });
  s.set("raw", { opacity: 1 });
  await s.come("doc", 14);
  await s.wait(1.6);
  await s.to("raw", { opacity: 0 }, { duration: 0.3 });
  show({ mood: "typing", say: "Writing it up", step: 1 });
  await s.type("heading", TITLE, 28);
  await s.type("text", TEXT, 70);
  show({ mood: "working", say: "Sorting out who does what", step: 2 });
  await s.come("who", 6);
  for (const i of JOBS.keys()) {
    await s.come(`job-${i}`, 6);
    await s.wait(0.25);
  }
  show({ say: "Adding the poster it made", step: 3 });
  await s.to("poster", { opacity: [0, 1], scale: [0.92, 1] }, { duration: 0.5, ease: "backOut" });
  await s.wait(0.5);
}

export const docs: Flow = {
  id: "docs",
  name: "Docs",
  Icon: FileText,
  soon: true,
  ask: "Write up the planning call",
  steps: ["Reads the notes", "Writes the summary", "Lists who does what", "Adds the poster"],
  done: "Done. A page you can share",
  held: "pencil",
  alt: "Arture writes up a planning call as a page with a summary, a list of jobs and the poster",
  Art,
  play,
};
