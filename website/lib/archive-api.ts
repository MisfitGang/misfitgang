/**
 * Where the archive lives. The same Newly Backend the phone app talks to.
 *
 * Set NEXT_PUBLIC_API_URL when building for production (its value ends
 * `-prod.api.newlyapp.com`); the fallback is this project's dev service, which is
 * what the editor uses while the archive is still being built.
 */
export const API_URL =
  process.env.NEXT_PUBLIC_API_URL ??
  "https://api-b3c1c7f4-07f8-47bc-aeed-83c94d212f51-dev.api.newlyapp.com";

export type SharedPhoto = {
  id: string;
  number: number;
  title: string;
  caption: string | null;
  width: number;
  height: number;
  createdAt: string;
  url: string;
};

export class ArchiveError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ArchiveError";
  }
}

export async function listPhotos(): Promise<SharedPhoto[]> {
  const res = await fetch(`${API_URL}/archive/photos`, { cache: "no-store" });
  if (!res.ok) throw new ArchiveError("No se pudo leer el archivo", res.status);
  const data = (await res.json()) as { photos: SharedPhoto[] };
  return data.photos;
}

/** True when the password is the archive's. The server checks it; nothing about it is
 *  stored in the browser beyond the session it is kept in. */
export async function checkKey(key: string): Promise<boolean> {
  const res = await fetch(`${API_URL}/archive/key`, {
    headers: { "X-Archive-Key": key },
    cache: "no-store",
  });
  return res.ok;
}

/** Reads a picture's real pixel size in the browser, which the server stores so the
 *  phone can lay the frame out at its own proportions before the image arrives. */
async function dimensionsOf(file: File): Promise<{ width: number; height: number }> {
  const bitmap = await createImageBitmap(file);
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

export async function uploadPhoto(file: File, key: string): Promise<SharedPhoto> {
  const { width, height } = await dimensionsOf(file);
  const bare = file.name.replace(/\.[^.]+$/, "").trim();

  const body = new FormData();
  body.append("file", file, file.name);
  body.append("width", String(width));
  body.append("height", String(height));
  body.append("title", bare.length > 0 ? bare : "Sin título");

  const res = await fetch(`${API_URL}/archive/photos`, {
    method: "POST",
    headers: { "X-Archive-Key": key },
    body,
  });
  if (!res.ok) throw new ArchiveError("No se pudo subir", res.status);
  const data = (await res.json()) as { photo: SharedPhoto };
  return data.photo;
}

export async function deletePhoto(id: string, key: string): Promise<void> {
  const res = await fetch(`${API_URL}/archive/photos/${id}`, {
    method: "DELETE",
    headers: { "X-Archive-Key": key },
  });
  if (!res.ok) throw new ArchiveError("No se pudo quitar", res.status);
}
