"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import {
  ArchiveError,
  checkKey,
  deletePhoto,
  listPhotos,
  uploadPhoto,
  type SharedPhoto,
} from "@/lib/archive-api";

const KEY_STORAGE = "misfit-archive-key";

type Upload = { id: string; name: string; state: "sending" | "done" | "failed" };

/**
 * The editor. Unlock once with the archive password, then drop pictures in — each one
 * goes straight to the same shelf the phone app reads, so it is on every phone the next
 * time the gallery is opened or pulled down.
 *
 * The password lives only in this browser's localStorage: the server holds a secret and
 * a hash, the page never holds the image of it beyond what it needs to sign a request.
 */
export function ArchiveEditor() {
  const [key, setKey] = useState<string | null>(null);
  const [typed, setTyped] = useState("");
  const [checking, setChecking] = useState(false);
  const [badKey, setBadKey] = useState(false);

  const [photos, setPhotos] = useState<SharedPhoto[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [dragging, setDragging] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      setPhotos(await listPhotos());
      setOffline(false);
    } catch {
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const saved = window.localStorage.getItem(KEY_STORAGE);
    if (saved) setKey(saved);
    void load();
  }, [load]);

  const unlock = async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || checking) return;
    setChecking(true);
    setBadKey(false);
    const ok = await checkKey(trimmed);
    setChecking(false);
    if (!ok) {
      setBadKey(true);
      return;
    }
    window.localStorage.setItem(KEY_STORAGE, trimmed);
    setKey(trimmed);
    setTyped("");
  };

  const lock = () => {
    window.localStorage.removeItem(KEY_STORAGE);
    setKey(null);
    setPhotos((current) => current);
  };

  const send = async (files: FileList | File[]) => {
    if (!key) return;
    const list = Array.from(files).filter((file) => file.type.startsWith("image/"));
    if (list.length === 0) return;
    setError(null);

    const queued: Upload[] = list.map((file) => ({
      id: `${file.name}-${file.size}-${Math.random().toString(36).slice(2)}`,
      name: file.name,
      state: "sending",
    }));
    setUploads((current) => [...queued, ...current]);

    for (let i = 0; i < list.length; i++) {
      const entry = queued[i];
      try {
        const photo = await uploadPhoto(list[i], key);
        setPhotos((current) => [...current, photo]);
        setUploads((current) =>
          current.map((u) => (u.id === entry.id ? { ...u, state: "done" } : u)),
        );
      } catch (err) {
        setUploads((current) =>
          current.map((u) => (u.id === entry.id ? { ...u, state: "failed" } : u)),
        );
        if (err instanceof ArchiveError && err.status === 401) {
          setBadKey(true);
          setKey(null);
          window.localStorage.removeItem(KEY_STORAGE);
          setError("La contraseña ya no vale. Vuelve a desbloquear.");
          return;
        }
        setError("Una foto no se pudo subir. Prueba otra vez.");
      }
    }
  };

  const remove = async (photo: SharedPhoto) => {
    if (!key || removing) return;
    setRemoving(photo.id);
    try {
      await deletePhoto(photo.id, key);
      setPhotos((current) => current.filter((p) => p.id !== photo.id));
    } catch (err) {
      setError(
        err instanceof ArchiveError && err.status === 401
          ? "La contraseña ya no vale. Vuelve a desbloquear."
          : "No se pudo quitar esa foto.",
      );
    } finally {
      setRemoving(null);
    }
  };

  return (
    <section id="editor" className="mx-auto max-w-6xl px-6">
      {/* ── the lock ─────────────────────────────────────────────────────────── */}
      <div className="relative -mt-6 mb-14 rounded-2xl border border-white/10 bg-card/90 p-6 shadow-[0_30px_80px_-40px_rgba(0,0,0,0.9)] backdrop-blur md:-mt-10 md:p-8">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-sm">
            <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.32em] text-muted-foreground">
              El editor
            </p>
            <h2 className="font-display text-3xl">Solo tú puedes tocar aquí</h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Escribe la contraseña del archivo. Se queda guardada en este navegador hasta
              que pulses «Bloquear».
            </p>
          </div>

          {key ? (
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-foreground">
                <span className="size-1.5 rounded-full bg-foreground" /> Desbloqueado
              </span>
              <button
                type="button"
                onClick={lock}
                className="rounded-full border border-white/15 px-4 py-2 text-[13px] font-medium transition hover:border-white/40">
                Bloquear
              </button>
            </div>
          ) : (
            <form
              className="flex w-full max-w-sm items-center gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void unlock(typed);
              }}>
              <input
                type="password"
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                placeholder="Contraseña del archivo"
                autoComplete="current-password"
                className={cn(
                  "h-11 flex-1 rounded-full border bg-background/60 px-4 text-sm outline-none transition placeholder:text-muted-foreground/70 focus:border-white/40",
                  badKey ? "border-destructive/80" : "border-white/15",
                )}
              />
              <button
                type="submit"
                disabled={checking || typed.trim().length === 0}
                className="h-11 rounded-full bg-foreground px-5 text-sm font-semibold text-background transition hover:opacity-85 disabled:opacity-40">
                {checking ? "…" : "Desbloquear"}
              </button>
            </form>
          )}
        </div>

        {badKey ? (
          <p className="mt-3 text-[13px] text-destructive">
            Esa no es la contraseña del archivo.
          </p>
        ) : null}
        {error ? <p className="mt-3 text-[13px] text-destructive">{error}</p> : null}
      </div>

      {/* ── the dropzone ─────────────────────────────────────────────────────── */}
      <div
        onDragOver={(event) => {
          if (!key) return;
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          if (key) void send(event.dataTransfer.files);
        }}
        className={cn(
          "relative overflow-hidden rounded-2xl border border-dashed p-10 text-center transition md:p-14",
          key
            ? dragging
              ? "border-foreground/70 bg-foreground/[0.06]"
              : "border-white/15 hover:border-white/30"
            : "border-white/10 opacity-45",
        )}>
        <div className="bg-sheet pointer-events-none absolute inset-0 opacity-60" aria-hidden />
        <div className="relative">
          <div className="mx-auto mb-5 flex size-14 items-center justify-center rounded-full border border-white/15 font-mono text-xl">
            ＋
          </div>
          <p className="font-display text-2xl">
            {key ? "Arrastra fotos aquí" : "Desbloquea para subir fotos"}
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            JPG, PNG o WebP, hasta 12 MB cada una. Suben al archivo compartido y aparecen en
            la app de todas las personas que la tienen.
          </p>
          <button
            type="button"
            disabled={!key}
            onClick={() => inputRef.current?.click()}
            className="mt-6 rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background transition hover:opacity-85 disabled:opacity-40">
            Elegir fotos
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="hidden"
            onChange={(event) => {
              if (event.target.files) void send(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
      </div>

      {uploads.length > 0 ? (
        <ul className="mt-4 flex flex-wrap gap-2">
          {uploads.map((u) => (
            <li
              key={u.id}
              className={cn(
                "flex max-w-full items-center gap-2 rounded-full border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.12em]",
                u.state === "failed"
                  ? "border-destructive/50 text-destructive"
                  : u.state === "done"
                    ? "border-white/20 text-muted-foreground"
                    : "border-white/20 text-foreground",
              )}>
              <span className="max-w-[16rem] truncate normal-case tracking-normal">
                {u.name}
              </span>
              <span>{u.state === "sending" ? "subiendo…" : u.state === "done" ? "✓" : "falló"}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {/* ── the sheet ────────────────────────────────────────────────────────── */}
      <div className="mt-20 flex items-end justify-between gap-4">
        <h2 className="font-display text-4xl tracking-tight">En el archivo</h2>
        <button
          type="button"
          onClick={() => void load()}
          className="rounded-full border border-white/15 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-muted-foreground transition hover:border-white/40 hover:text-foreground">
          Actualizar
        </button>
      </div>
      <p className="mt-2 font-mono text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
        {loading
          ? "Cargando…"
          : `${photos.length} ${photos.length === 1 ? "fotografía" : "fotografías"}`}
        {offline ? " · sin conexión" : ""}
      </p>

      {loading ? (
        <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div
              key={index}
              className="aspect-[4/5] animate-pulse rounded-xl border border-white/5 bg-card"
            />
          ))}
        </div>
      ) : photos.length === 0 ? (
        <div className="mt-10 rounded-2xl border border-white/10 bg-card p-10 text-center text-sm text-muted-foreground">
          Todavía no has subido ninguna foto. El archivo enseña las nueve que vienen
          dentro de la app; las que subas se suman a ellas.
        </div>
      ) : (
        <ul className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {photos.map((photo, index) => (
            <li
              key={photo.id}
              className="animate-print group relative overflow-hidden rounded-xl border border-white/10 bg-card"
              style={{ animationDelay: `${Math.min(index, 8) * 45}ms` }}>
              <div className="relative aspect-[4/5] overflow-hidden bg-black">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photo.url}
                  alt={photo.title}
                  loading="lazy"
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
                />
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-[13px]">{photo.title}</p>
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    {String(photo.number).padStart(2, "0")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void remove(photo)}
                  disabled={!key || removing === photo.id}
                  title={key ? "Quitar del archivo" : "Necesita la contraseña"}
                  className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground transition hover:border-destructive/60 hover:text-destructive disabled:opacity-30">
                  {removing === photo.id ? "…" : "Quitar"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
