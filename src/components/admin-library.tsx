"use client";

import { useEffect, useState } from "react";
import type { FormEvent, ChangeEvent } from "react";
import { getSupabase } from "@/lib/supabase";

type Track = { id: string; title: string; artist: string | null; file_path: string };

const MAX_FILE_SIZE = 50 * 1024 * 1024;

function cleanFileName(name: string) {
  return name.normalize("NFKD").replace(/[^a-zA-Z0-9._-]/g, "-").replace(/-+/g, "-").slice(-100);
}

export default function AdminLibrary() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signedIn, setSignedIn] = useState(false);
  const [checking, setChecking] = useState(true);
  const [tracks, setTracks] = useState<Track[]>([]);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const client = getSupabase();
    void client.auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session));
      setChecking(false);
    });
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session));
    });
    return () => listener.subscription.unsubscribe();
  }, []);

  async function loadAdminTracks() {
    const { data, error: queryError } = await getSupabase()
      .from("tracks").select("id,title,artist,file_path").order("created_at", { ascending: false });
    if (queryError) throw queryError;
    setTracks((data ?? []) as Track[]);
  }

  useEffect(() => {
    if (signedIn) void loadAdminTracks().catch((cause) => setError(cause instanceof Error ? cause.message : "Could not load tracks."));
  }, [signedIn]);

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setMessage("");
    try {
      const { error: authError } = await getSupabase().auth.signInWithPassword({ email, password });
      if (authError) throw authError;
      setPassword("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Sign in failed.");
    } finally { setBusy(false); }
  }

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setError(""); setMessage("");
    if (selected && (selected.type !== "audio/mpeg" || !selected.name.toLowerCase().endsWith(".mp3"))) {
      setFile(null); event.target.value = ""; setError("Please choose an MP3 file."); return;
    }
    if (selected && selected.size > MAX_FILE_SIZE) {
      setFile(null); event.target.value = ""; setError("This MP3 is larger than 50 MB."); return;
    }
    setFile(selected);
    if (selected && !title.trim()) setTitle(selected.name.replace(/\.mp3$/i, "").replace(/[_-]+/g, " "));
  }

  async function uploadTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!file || !title.trim()) return;
    setBusy(true); setError(""); setMessage("");
    const client = getSupabase();
    const path = `tracks/${crypto.randomUUID()}-${cleanFileName(file.name)}`;
    try {
      const { error: uploadError } = await client.storage.from("music").upload(path, file, {
        contentType: "audio/mpeg", cacheControl: "3600", upsert: false,
      });
      if (uploadError) throw uploadError;

      const { error: insertError } = await client.from("tracks").insert({
        title: title.trim(), artist: artist.trim() || null, file_path: path,
      });
      if (insertError) {
        await client.storage.from("music").remove([path]);
        throw insertError;
      }
      setTitle(""); setArtist(""); setFile(null);
      const input = document.getElementById("mp3-file") as HTMLInputElement | null;
      if (input) input.value = "";
      await loadAdminTracks();
      setMessage("Your song has been added to the library.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Upload failed.");
    } finally { setBusy(false); }
  }

  async function deleteTrack(track: Track) {
    if (!window.confirm(`Delete “${track.title}” from the library?`)) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const client = getSupabase();
      const { error: rowError } = await client.from("tracks").delete().eq("id", track.id);
      if (rowError) throw rowError;
      const { error: fileError } = await client.storage.from("music").remove([track.file_path]);
      if (fileError) throw fileError;
      await loadAdminTracks();
      setMessage("Song deleted.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not delete the song.");
    } finally { setBusy(false); }
  }

  async function signOut() {
    await getSupabase().auth.signOut();
  }

  if (checking) return <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">Checking administrator session…</div>;

  if (!signedIn) {
    return (
      <form onSubmit={signIn} className="w-full max-w-md rounded-3xl border border-neutral-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-6">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Private area</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950">Administrator sign in</h1>
          <p className="mt-2 text-sm leading-6 text-neutral-500">Sign in with the administrator account you created in Supabase.</p>
        </div>
        <label className="mb-4 block text-sm font-medium text-neutral-700">Email
          <input required type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-neutral-500" />
        </label>
        <label className="mb-5 block text-sm font-medium text-neutral-700">Password
          <input required type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-neutral-500" />
        </label>
        {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        <button disabled={busy} className="min-h-12 w-full rounded-xl bg-neutral-950 px-4 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    );
  }

  return (
    <section className="w-full max-w-2xl">
      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-neutral-500">Administrator</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-neutral-950">Manage music</h1>
        </div>
        <button onClick={() => void signOut()} className="rounded-xl border border-neutral-200 px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-white">Sign out</button>
      </div>

      <form onSubmit={uploadTrack} className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7">
        <h2 className="font-semibold text-neutral-950">Add a song</h2>
        <p className="mt-1 text-sm text-neutral-500">Upload an MP3 file up to 50 MB.</p>
        <label className="mt-5 block text-sm font-medium text-neutral-700">MP3 file
          <input id="mp3-file" required type="file" accept=".mp3,audio/mpeg" onChange={chooseFile} className="mt-2 block w-full rounded-xl border border-neutral-200 p-3 text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-neutral-100 file:px-3 file:py-2 file:text-sm file:font-medium" />
        </label>
        {file && <p className="mt-2 text-xs text-neutral-500">{file.name} · {(file.size / (1024 * 1024)).toFixed(1)} MB</p>}
        <label className="mt-4 block text-sm font-medium text-neutral-700">Song title
          <input required value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Traditional song" className="mt-2 min-h-11 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-neutral-500" />
        </label>
        <label className="mt-4 block text-sm font-medium text-neutral-700">Artist (optional)
          <input value={artist} onChange={(event) => setArtist(event.target.value)} placeholder="Artist name" className="mt-2 min-h-11 w-full rounded-xl border border-neutral-200 px-3 outline-none focus:border-neutral-500" />
        </label>
        {error && <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
        {message && <p role="status" className="mt-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{message}</p>}
        <button disabled={busy || !file} className="mt-5 min-h-12 w-full rounded-xl bg-neutral-950 px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50">{busy ? "Working…" : "Upload to music library"}</button>
      </form>

      <div className="mt-8">
        <h2 className="mb-3 font-semibold text-neutral-950">Library tracks ({tracks.length})</h2>
        {tracks.length === 0 ? <p className="rounded-2xl border border-dashed border-neutral-300 p-6 text-center text-sm text-neutral-500">No songs uploaded yet.</p> : (
          <div className="space-y-2">
            {tracks.map((track) => (
              <div key={track.id} className="flex items-center gap-3 rounded-xl border border-neutral-200 bg-white p-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-neutral-100 text-lg">♫</div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-neutral-900">{track.title}</p><p className="truncate text-xs text-neutral-500">{track.artist || "Unknown artist"}</p></div>
                <button disabled={busy} onClick={() => void deleteTrack(track)} className="rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">Delete</button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
