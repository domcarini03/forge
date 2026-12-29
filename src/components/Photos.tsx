import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import type { ProgressPhoto } from "../data/models";
import { personal, writeEntry } from "../data/store";
import { Editor, base } from "./PersonalEditor";

// Decode and re-encode locally. The source file and its metadata are never stored.
async function compress(file: File) {
  if (!file?.size) throw Error("Choose a photo or take one first.");
  const image = new Image();
  const url = URL.createObjectURL(file);
  try {
    image.src = url;
    await image.decode();
    const ratio = Math.min(
      1,
      1920 / Math.max(image.naturalWidth, image.naturalHeight),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.naturalWidth * ratio));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * ratio));
    const ctx = canvas.getContext("2d")!;
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.86),
    );
    canvas.width = canvas.height = 0;
    if (!blob) throw Error();
    return blob;
  } catch {
    throw Error("Could not read this photo. Try a smaller JPEG or PNG.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
function Picture({
  photo,
  download = false,
}: {
  photo: ProgressPhoto;
  download?: boolean;
}) {
  const [url, set] = useState("");
  useEffect(() => {
    const src = URL.createObjectURL(photo.imageBlob);
    set(src);
    return () => URL.revokeObjectURL(src);
  }, [photo.imageBlob]);
  return (
    <figure>
      {url && (
        <img
          decoding="async"
          loading={download ? "eager" : "lazy"}
          src={url}
          alt={(photo.view || "Progress photo") + " " + photo.localDate}
        />
      )}
      <figcaption>
        {photo.view || "Photo"}
        <small>{photo.localDate}</small>
      </figcaption>
      {download && url && (
        <a
          download={
            "forge-" +
            photo.localDate +
            "-" +
            photo.id +
            "." +
            (photo.mimeType === "image/jpeg"
              ? "jpg"
              : photo.mimeType.split("/")[1])
          }
          href={url}
        >
          Export photo
        </a>
      )}
    </figure>
  );
}
function FileChoice() {
  const [file, set] = useState<File>();
  const [url, preview] = useState("");
  useEffect(() => {
    if (!file) return;
    const src = URL.createObjectURL(file);
    preview(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <>
      <div className="photoActions">
        {["Choose photo", "Use camera"].map((label, i) => (
          <label key={label}>
            {label}
            <input
              name={i ? "camera" : "file"}
              type="file"
              accept="image/*"
              capture={i ? "environment" : undefined}
              onChange={(e) => {
                const next = e.target.files?.[0];
                if (next) {
                  const other = e.target.form?.elements.namedItem(
                    i ? "file" : "camera",
                  ) as HTMLInputElement;
                  other.value = "";
                  set(next);
                }
              }}
            />
          </label>
        ))}
      </div>
      {url && <img className="preview" src={url} alt="Photo preview" />}
    </>
  );
}
const views = ["Front", "Side", "Back"];
export function Photos() {
  const comparison = useRef<HTMLHeadingElement>(null);
  const [limit, more] = useState(12);
  const photos =
    useLiveQuery(
      () =>
        personal.photos
          .orderBy("localDate")
          .reverse()
          .limit(limit + 1)
          .toArray(),
      [limit],
    ) ?? [];
  const [edit, set] = useState<ProgressPhoto | "new">(),
    [view, choose] = useState("Front"),
    [ids, compare] = useState<string[]>([]);
  const row = edit === "new" ? undefined : edit;
  const selected = photos
    .filter((p) => ids.includes(p.id))
    .sort((a, b) => a.localDate.localeCompare(b.localDate));
  useEffect(() => {
    if (selected.length === 2)
      comparison.current?.scrollIntoView({ block: "start" });
  }, [selected.length]);
  function open(p?: ProgressPhoto) {
    choose(
      p?.view
        ? (views.find((v) => v.toLowerCase() === p.view?.toLowerCase()) ??
            "Custom")
        : "Front",
    );
    set(p ?? "new");
  }
  return (
    <section>
      <div className="flex justify-between items-center">
        <h2>Progress photos</h2>
        <button onClick={() => open()}>Add photo</button>
      </div>
      <small>
        Private to this device. Photos are compressed here. Export a copy before
        clearing site data.
      </small>
      {selected.length === 2 && (
        <>
          <h2 ref={comparison}>Comparison</h2>
          <div className="photoGrid comparison">
            {selected.map((p) => (
              <button key={p.id} onClick={() => open(p)}>
                <Picture photo={p} />
              </button>
            ))}
          </div>
        </>
      )}
      {selected.length > 0 && (
        <button onClick={() => compare([])}>Clear selection</button>
      )}
      {photos.length ? (
        <>
          <p>Tap a photo to view or export. Select two to compare.</p>
          <div className="photoGrid">
            {photos.slice(0, limit).map((p) => {
              const checked = ids.includes(p.id);
              return (
                <div key={p.id}>
                  <button
                    aria-label={"View " + p.view + " " + p.localDate}
                    onClick={() => open(p)}
                  >
                    <Picture photo={p} />
                  </button>
                  <button
                    disabled={!checked && selected.length === 2}
                    aria-pressed={checked}
                    onClick={() =>
                      compare(
                        checked
                          ? ids.filter((i) => i !== p.id)
                          : [...selected.map((r) => r.id), p.id],
                      )
                    }
                  >
                    {checked ? "Selected" : "Compare"}
                  </button>
                </div>
              );
            })}
          </div>
          {photos.length > limit && (
            <button onClick={() => more(limit + 12)}>
              Show earlier photos
            </button>
          )}
        </>
      ) : (
        <p>Add two dated photos for a side-by-side comparison.</p>
      )}
      {edit && (
        <Editor
          name="photo"
          row={row}
          close={() => set(undefined)}
          remove={async () => {
            await writeEntry(personal.photos, row);
            compare(ids.filter((i) => i !== row?.id));
          }}
          save={async (f) => {
            const label =
              view === "Custom" ? String(f.get("label") ?? "").trim() : view;
            if (!label) throw Error("Enter a view label.");
            const file = f.get("file") as File;
            const imageBlob =
              row?.imageBlob ??
              (await compress(file?.size ? file : (f.get("camera") as File)));
            await writeEntry(personal.photos, row, {
              ...base(f, row?.id),
              view: label,
              imageBlob,
              mimeType: imageBlob.type,
            });
          }}
        >
          {row ? <Picture photo={row} download /> : <FileChoice />}
          <label>
            View
            <select
              name="view"
              aria-label="Photo view"
              value={view}
              onChange={(e) => choose(e.target.value)}
            >
              {[...views, "Custom"].map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {view === "Custom" && (
            <label>
              Custom view
              <input
                required
                maxLength={64}
                name="label"
                defaultValue={row?.view}
              />
            </label>
          )}
        </Editor>
      )}
    </section>
  );
}
