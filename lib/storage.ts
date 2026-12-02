import "server-only";
import { put, get, del } from "@vercel/blob";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";

/**
 * Uploads are stored PRIVATELY (resumes contain personal data). They are only
 * ever served through /api/files/[id], which checks ownership or the
 * student's "show resume" privacy setting.
 *
 * Production: Vercel Blob (private access). Local dev without a token: ./.uploads
 */
const useBlob = Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const access = (process.env.BLOB_ACCESS as "public" | "private" | undefined) ?? "private";
const LOCAL_DIR = path.join(process.cwd(), ".uploads");

export async function saveFile(key: string, bytes: Buffer, contentType: string): Promise<string> {
  if (useBlob) {
    const blob = await put(key, bytes, { access, contentType, addRandomSuffix: true });
    return blob.url;
  }
  const safe = key.replace(/[^a-zA-Z0-9._/-]/g, "_");
  const file = path.join(LOCAL_DIR, `${Date.now()}-${safe.replace(/\//g, "_")}`);
  await mkdir(LOCAL_DIR, { recursive: true });
  await writeFile(file, bytes);
  return `local:${path.basename(file)}`;
}

export async function readStoredFile(ref: string): Promise<Buffer> {
  if (ref.startsWith("local:")) {
    return readFile(path.join(LOCAL_DIR, path.basename(ref.slice(6))));
  }
  const res = await get(ref, { access });
  if (!res || !("stream" in res) || !res.stream) throw new Error("File not found");
  return Buffer.from(await new Response(res.stream as ReadableStream).arrayBuffer());
}

export async function deleteStoredFile(ref: string) {
  try {
    if (ref.startsWith("local:")) await rm(path.join(LOCAL_DIR, path.basename(ref.slice(6))));
    else await del(ref);
  } catch {
    // best effort
  }
}
