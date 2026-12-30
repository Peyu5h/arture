import { Button, Dialog, DialogContent, DialogFooter, Input } from "@arture/ui";
import type { Question } from "./session";

// asked for once and never kept: the file is stored here without its protection
export function PasswordWindow({ asking }: { asking: Question }) {
  const { name, again, answer } = asking;
  return (
    <Dialog open onOpenChange={() => answer(null)}>
      <DialogContent title="This file needs a password" description={name}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            answer(String(new FormData(e.currentTarget).get("password") ?? ""));
          }}
          className="flex flex-col gap-4"
        >
          <div>
            <Input
              autoFocus
              required
              name="password"
              type="password"
              autoComplete="off"
              aria-label="Password"
              aria-invalid={again || undefined}
              aria-describedby={again ? "pdf-wrong" : undefined}
            />
            {again && (
              <p id="pdf-wrong" role="alert" className="mt-1.5 text-danger text-xs">
                That is not the password of this file.
              </p>
            )}
            <p className="mt-2 text-fg-muted text-xs">
              The copy on this device is kept open. You can set a password when you save.
            </p>
          </div>
          <DialogFooter>
            <Button type="button" onClick={() => answer(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary">
              Open
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
