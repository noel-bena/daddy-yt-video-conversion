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
      <div className="mb-6 flex flex-col gap-3 border-b border-[#d8c7a9] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#9a6246]">Your collection</p>
          <h2 className="mt-1 font-serif text-3xl font-semibold tracking-tight text-[#30271f]">The music archive</h2>
        </div>
        <div className="flex items-center gap-2 self-start rounded-full border border-[#d8c7a9] bg-[#eee4d2] px-4 py-2 text-sm text-[#65594b] sm:self-auto">
          <span aria-hidden="true" className="text-[#8b4b35]">♫</span>
          {tracks.length} {tracks.length === 1 ? "song" : "songs"}
        </div>
      </div>

      <label className="mb-5 flex items-center gap-3 rounded-xl border border-[#d8c7a9] bg-[#fffaf1] px-4 py-3 shadow-sm focus-within:border-[#9a6246]">
        <span aria-hidden="true" className="text-[#9a6246]">⌕</span>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search songs or artists"
          className="w-full bg-transparent text-sm text-[#30271f] outline-none placeholder:text-[#a39583]"
          aria-label="Search songs or artists"
        />
      </label>

      {loading && <div className="rounded-2xl border border-[#d8c7a9] bg-[#fffaf1] p-8 text-center text-sm text-[#766957]">Loading your music…</div>}
      {error && <div role="alert" className="rounded-xl border border-[#d8b5a6] bg-[#f8e9e2] p-4 text-sm text-[#873e2d]">{error}</div>}

      {!loading && !error && filteredTracks.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#c9b693] bg-[#fffaf1] px-6 py-14 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#e9dfcc] text-2xl text-[#8b4b35]">♫</div>
          <h3 className="font-serif text-xl font-semibold text-[#30271f]">{tracks.length === 0 ? "Your library is waiting" : "No matching songs"}</h3>
          <p className="mt-1 text-sm text-[#766957]">
            {tracks.length === 0 ? "Music added by the library administrator will appear here." : "Try another song title or artist."}
          </p>
        </div>
      )}

      <div className="space-y-3">
        {filteredTracks.map((track) => (
          <article key={track.id} className="rounded-2xl border border-[#ddceb4] bg-[#fffaf1] p-4 shadow-[0_3px_12px_rgba(68,48,28,0.05)] transition-colors hover:border-[#b98b5a]">
            <div className="flex items-start gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-[#c69b61] bg-[#344b3b] text-xl text-[#f7edda]">♫</div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-semibold text-[#30271f]">{track.title}</h3>
                <p className="mt-0.5 truncate text-sm text-[#837461]">{track.artist || "Unknown artist"}</p>
              </div>
              <a
                href={track.downloadUrl}
                className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl bg-[#8b4b35] px-3 text-sm font-semibold text-white hover:bg-[#713a2a]"
                aria-label={`Download ${track.title}`}
              >
                Download
              </a>
            </div>
            <audio controls preload="none" src={track.playUrl} className="mt-4 w-full accent-[#8b4b35]" />
          </article>
        ))}
      </div>
      <button type="button" onClick={() => void loadTracks()} className="mt-6 w-full rounded-xl border border-[#c9b693] bg-[#eee4d2] px-4 py-3 text-sm font-semibold text-[#514333] hover:bg-[#e6d8bf]">
        Refresh library
      </button>
    </section>
  );
}
