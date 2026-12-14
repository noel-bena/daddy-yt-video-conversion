"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { getSupabase } from "@/lib/supabase";

type Track = {
  id: string;
  title: string;
  artist: string | null;
  file_path: string;
  created_at: string;
};

type TrackWithUrls = Track & { playUrl: string; downloadUrl: string };

export default function MusicLibrary() {
  const [tracks, setTracks] = useState<TrackWithUrls[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  const loadTracks = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const client = getSupabase();
      const { data, error: queryError } = await client
        .from("tracks")
        .select("id,title,artist,file_path,created_at")
        .order("created_at", { ascending: false });
      if (queryError) throw queryError;

      const rows = (data ?? []) as Track[];
      const hydrated = await Promise.all(rows.map(async (track) => {
        const [play, download] = await Promise.all([
          client.storage.from("music").createSignedUrl(track.file_path, 60 * 60),
          client.storage.from("music").createSignedUrl(track.file_path, 60 * 60, { download: true }),
        ]);
        if (play.error) throw play.error;
        if (download.error) throw download.error;
        return { ...track, playUrl: play.data.signedUrl, downloadUrl: download.data.signedUrl };
      }));
      setTracks(hydrated);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "The music library could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadTracks(); }, [loadTracks]);

  const filteredTracks = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return tracks;
    return tracks.filter((track) =>
      track.title.toLowerCase().includes(term) ||
      (track.artist ?? "").toLowerCase().includes(term)
    );
  }, [tracks, search]);

  return (
    <section className="w-full max-w-3xl">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-neutral-500">Your collection</p>
          <h2 className="text-2xl font-semibold tracking-tight text-neutral-950">All music</h2>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-neutral-200 bg-white px-3 py-2 text-sm text-neutral-500">
          <span aria-hidden="true">♫</span>
          {tracks.length} {tracks.length === 1 ? "song" : "songs"}
        </div>
      </div>

      <label className="mb-5 flex items-center gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3">
        <span aria-hidden="true" className="text-neutral-400">⌕</span>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search songs or artists"
          className="w-full bg-transparent text-sm outline-none placeholder:text-neutral-400"
          aria-label="Search songs or artists"
        />
      </label>

      {loading && <div className="rounded-2xl border border-neutral-200 bg-white p-8 text-center text-sm text-neutral-500">Loading your music…</div>}
      {error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}

      {!loading && !error && filteredTracks.length === 0 && (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-neutral-100 text-2xl text-neutral-500">♫</div>
          <h3 className="font-semibold text-neutral-900">{tracks.length === 0 ? "Your library is waiting" : "No matching songs"}</h3>
          <p className="mt-1 text-sm text-neutral-500">
            {tracks.length === 0 ? "Music added by the library administrator will appear here." : "Try another song title or artist."}
          </p>
        </div>
      )}

      <div className="space-y-3">
        {filteredTracks.map((track) => (
          <article key={track.id} className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-neutral-950 text-xl text-white">♫</div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold text-neutral-950">{track.title}</h3>
                <p className="mt-0.5 truncate text-sm text-neutral-500">{track.artist || "Unknown artist"}</p>
              </div>
              <a
                href={track.downloadUrl}
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-neutral-950 px-3 text-sm font-semibold text-white hover:bg-neutral-800"
                aria-label={`Download ${track.title}`}
              >
                Download
              </a>
            </div>
            <audio controls preload="none" src={track.playUrl} className="mt-4 w-full" />
          </article>
        ))}
      </div>
      <button type="button" onClick={() => void loadTracks()} className="mt-6 w-full rounded-xl border border-neutral-200 bg-white px-4 py-3 text-sm font-medium text-neutral-600 hover:bg-neutral-50">
        Refresh library
      </button>
    </section>
  );
}
