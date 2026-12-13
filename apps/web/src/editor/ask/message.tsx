import { needsApproval } from "@arture/ai-client";
import { PAIRINGS, PALETTES } from "@arture/templates";
import { cn } from "@arture/ui";
import { getToolName, isToolUIPart, type UIMessage } from "ai";
import { BookOpen, Check, FileSearch, Palette, Search, TriangleAlert, X, Zap } from "lucide-react";
import { z } from "zod";
import { ApproveCard, AskCard, PlanCard } from "./cards";
import { touched } from "./focus";

const icon = { size: 14, strokeWidth: 1.5, absoluteStrokeWidth: true };
const WRITES = new Set(["apply_ops", "apply_palette", "apply_fonts", "add_element"]);

const Applied = z.object({
  ok: z.boolean(),
  applied: z.number().optional(),
  declined: z.boolean().optional(),
  errors: z.array(z.object({ message: z.string() })).optional(),
});

export type Approval = {
  describe: (input: unknown) => string;
  draw: (canvas: HTMLCanvasElement, input: unknown, after: boolean) => void;
  approve: (toolCallId: string, input: unknown) => void;
  deny: (toolCallId: string) => void;
};

export function Message({
  m,
  undone,
  onUndo,
  onAnswer,
  onHover,
  approval,
}: {
  m: UIMessage;
  undone: ReadonlySet<string>;
  onUndo: (toolCallId: string) => void;
  onAnswer?: (toolCallId: string, answer: string) => void;
  onHover?: (ids: string[] | null) => void;
  approval?: Approval;
}) {
  if (m.role === "user")
    return (
      <div className="ml-6 rounded-md bg-surface-active px-3 py-2">
        {m.parts.map((p, i) =>
          // biome-ignore lint/suspicious/noArrayIndexKey: message parts only ever append
          p.type === "text" ? <p key={i}>{p.text}</p> : null,
        )}
      </div>
    );
  return (
    <div className="space-y-2">
      {m.parts.map((p, i) => {
        if (p.type === "text")
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: message parts only ever append
            <p key={i} className="leading-relaxed">
              {p.text}
            </p>
          );
        if (!isToolUIPart(p)) return null;
        const name = getToolName(p);
        const done = p.state === "output-available";
        if (name === "show_plan") {
          const after = m.parts.slice(i + 1);
          const steps = after.some((x) => x.type === "text" && x.text.trim())
            ? Number.POSITIVE_INFINITY
            : after.filter(
                (x) =>
                  isToolUIPart(x) && x.state === "output-available" && WRITES.has(getToolName(x)),
              ).length + 1;
          return <PlanCard key={p.toolCallId} input={p.input} done={steps} />;
        }
        if (name === "ask_user")
          return (
            <AskCard
              key={p.toolCallId}
              input={p.input}
              output={done ? p.output : undefined}
              onAnswer={
                p.state === "input-available" && onAnswer
                  ? (a) => onAnswer(p.toolCallId, a)
                  : undefined
              }
            />
          );
        if (name === "load_skill")
          return (
            <Step key={p.toolCallId} done={done} icon={<BookOpen {...icon} />}>
              {done ? "Read the guide" : "Reading the guide"}
            </Step>
          );
        if (name === "read_doc")
          return (
            <Step key={p.toolCallId} done={done} icon={<FileSearch {...icon} />}>
              {done ? "Read the page" : "Reading the page"}
            </Step>
          );
        if (name === "design_kit" || name === "find_elements")
          return (
            <Step
              key={p.toolCallId}
              done={done}
              icon={name === "design_kit" ? <Palette {...icon} /> : <Search {...icon} />}
            >
              {name === "design_kit"
                ? done
                  ? "Picked colours and type"
                  : "Picking colours and type"
                : done
                  ? "Searched elements"
                  : "Searching elements"}
            </Step>
          );
        if (approval && p.state === "input-available" && needsApproval(name, p.input)) {
          const input = p.input;
          const l = z.object({ label: z.string() }).safeParse(input);
          return (
            <ApproveCard
              key={p.toolCallId}
              label={l.success ? l.data.label : "this change"}
              summary={approval.describe(input)}
              draw={(c, after) => approval.draw(c, input, after)}
              onApprove={() => approval.approve(p.toolCallId, input)}
              onDeny={() => approval.deny(p.toolCallId)}
            />
          );
        }
        const label = z
          .union([
            z.object({ label: z.string() }),
            z.object({ name: z.string() }).transform((x) => ({ label: `Add ${x.name}` })),
            z.object({ colors: z.array(z.string()) }).transform(() => ({ label: "Brand colours" })),
            z.object({ id: z.string() }).transform((x) => ({
              label:
                (name === "apply_fonts" ? PAIRINGS : PALETTES).find((s) => s.id === x.id)?.name ??
                x.id,
            })),
          ])
          .safeParse(p.input);
        const out = done ? Applied.safeParse(p.output) : null;
        const declined = out?.success && out.data.declined;
        const failed = p.state === "output-error" || (out?.success && !out.data.ok);
        return (
          <Step
            key={p.toolCallId}
            done={done && !failed}
            icon={
              declined ? (
                <X {...icon} />
              ) : failed ? (
                <TriangleAlert {...icon} />
              ) : (
                <Check {...icon} />
              )
            }
            onHover={(on) => onHover?.(on ? touched(p) : null)}
          >
            <span className="min-w-0 flex-1 truncate">
              {declined
                ? "Kept as is, skipped"
                : failed
                  ? "Could not apply"
                  : done
                    ? "Applied"
                    : "Applying"}{" "}
              {label.success ? `“${label.data.label}”` : "changes"}
            </span>
            {done && !failed && undone.has(p.toolCallId) && (
              <span className="px-1 text-fg-subtle text-xs">Undone</span>
            )}
            {done && !failed && !undone.has(p.toolCallId) && (
              <UndoButton onClick={() => onUndo(p.toolCallId)} />
            )}
          </Step>
        );
      })}
    </div>
  );
}

// an editor command typed into the chat, run without the agent
export function Instant(p: {
  text: string;
  reply: string;
  ok: boolean;
  undo: boolean;
  undone: boolean;
  onUndo: () => void;
}) {
  return (
    <>
      <div className="ml-6 rounded-md bg-surface-active px-3 py-2">
        <p>{p.text}</p>
      </div>
      <Step done icon={p.ok ? <Zap {...icon} /> : <TriangleAlert {...icon} />}>
        <span className="min-w-0 flex-1 truncate">{p.reply}</span>
        {p.undone ? (
          <span className="px-1 text-fg-subtle text-xs">Undone</span>
        ) : (
          p.undo && <UndoButton onClick={p.onUndo} />
        )}
      </Step>
    </>
  );
}

function UndoButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-sm px-1 text-fg-muted text-xs hover:bg-surface-hover hover:text-fg focus-visible:outline-2 focus-visible:outline-ring"
    >
      Undo
    </button>
  );
}

function Step({
  done,
  icon: i,
  children,
  onHover,
}: {
  done: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
  onHover?: (on: boolean) => void;
}) {
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: hover only previews on the canvas
    <div
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      className={cn(
        "flex items-center gap-2 rounded-sm border border-border px-2 py-1.5 text-xs",
        !done && "animate-pulse text-fg-muted",
      )}
    >
      <span className="shrink-0 text-fg-muted">{i}</span>
      {children}
    </div>
  );
}
