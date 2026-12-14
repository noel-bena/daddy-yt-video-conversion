import MusicLibrary from "@/components/music-library";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center px-5 py-12 sm:px-6">
      <header className="mb-10 w-full max-w-3xl text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-neutral-950 text-2xl text-white">♫</div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">A little music, always close</p>
        <h1 className="mt-3 break-words text-2xl font-semibold leading-tight tracking-tight text-neutral-950 sm:text-4xl">Benanza Zisuh Denis’ Music Library</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-neutral-600 sm:text-base">A collection of songs to enjoy, wherever you are.</p>
      </header>
      <MusicLibrary />
      <footer className="mt-12 text-center text-xs text-neutral-400">
        <a href="/admin" className="hover:text-neutral-600">Library administration</a>
      </footer>
    </main>
  );
}
