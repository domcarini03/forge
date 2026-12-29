import { useState, useEffect, useRef, type ReactNode } from "react";
import type { Measurement, Recovery, ProgressPhoto } from "../data/models";
import { localDate } from "../data/store";
export function Editor({
  name,
  row,
  children,
  save,
  remove,
  close,
}: {
  name: string;
  row?: Measurement | Recovery | ProgressPhoto;
  children: ReactNode;
  save: (data: FormData) => Promise<void>;
  remove: () => Promise<void>;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, show] = useState(""),
    [busy, set] = useState(false);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  async function run(action: () => Promise<void>) {
    if (busy) return;
    set(true);
    try {
      await action();
      close();
    } catch (e) {
      show(
        e instanceof Error && e.constructor === Error
          ? e.message
          : "Could not save on this device. Check available storage and retry.",
      );
      set(false);
      dialog.current?.scrollTo(0, 0);
    }
  }
  return (
    <dialog
      className="personalEditor"
      ref={dialog}
      aria-label={name}
      onCancel={(e) => (busy ? e.preventDefault() : close())}
    >
      <div className="flex justify-between items-center">
        <h2>
          {row ? "Edit" : "New"} {name}
        </h2>
        <button disabled={busy} aria-label="Close editor" onClick={close}>
          ✕
        </button>
      </div>
      {error && (
        <p role="alert" className="text-orange">
          {error}
        </p>
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          run(() => save(data));
        }}
      >
        <fieldset disabled={busy}>
          <label>
            Date
            <input
              type="date"
              required
              name="date"
              max={localDate()}
              defaultValue={row?.localDate ?? localDate()}
            />
          </label>
          {children}
          <label>
            Notes (optional)
            <textarea name="notes" rows={2} defaultValue={row?.notes} />
          </label>
          <button className="primary">
            {busy ? "Saving…" : "Save " + name}
          </button>
          {row && (
            <button
              type="button"
              className="text-orange"
              onClick={() => {
                if (confirm("Delete this " + name + " from this device?"))
                  run(remove);
              }}
            >
              Delete {name}
            </button>
          )}
        </fieldset>
      </form>
    </dialog>
  );
}
export function base(f: FormData, id?: string) {
  return {
    id: id ?? crypto.randomUUID(),
    localDate: String(f.get("date")),
    notes: String(f.get("notes") ?? "").trim() || undefined,
  };
}
