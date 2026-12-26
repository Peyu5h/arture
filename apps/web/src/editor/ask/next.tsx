import { FollowUps } from "@arture/ui/agent";

// what to try after a finished design: what is left of a walk through, or a change most designs take
export function Next({
  left,
  photo,
  onStyles,
  onPick,
}: {
  left: { label: string; prompt: string }[];
  photo: boolean;
  onStyles: () => void;
  onPick: (text: string) => void;
}) {
  const ask = (label: string, prompt: string) => ({ label, onPick: () => onPick(prompt) });
  return (
    <FollowUps
      items={
        left.length
          ? left.map((t) => ask(t.label, t.prompt))
          : [
              { label: "Try other styles", onPick: onStyles },
              photo
                ? ask("Different photo", "Use a different photo")
                : ask("Add a photo", "Add a fitting photo to this"),
              ask("Bolder", "Bolder: larger type, stronger contrast"),
            ]
      }
    />
  );
}
