import MusicLibrary from "@/components/music-library";

export default function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center overflow-hidden px-5 py-10 sm:px-6 sm:py-14">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-2 bg-[repeating-linear-gradient(135deg,#8b3f2f_0_12px,#d39a55_12px_24px,#344b3b_24px_36px)]" />
      <header className="relative mb-10 w-full max-w-3xl text-center">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-[#c69b61] bg-[#344b3b] text-3xl text-[#f7edda] shadow-[0_0_0_6px_#eee1c9]">♫</div>
        <p className="text-[11px] font-bold uppercase tracking-[0.28em] text-[#8b4b35]">A heritage of songs · A lifetime of memories</p>
        <div className="mx-auto my-4 flex max-w-xs items-center justify-center gap-3 text-[#b47b3f]" aria-hidden="true">
          <span className="h-px flex-1 bg-[#d8bd91]" />
          <span className="text-lg">◆</span>
          <span className="h-px flex-1 bg-[#d8bd91]" />
        </div>
        <h1 className="mx-auto mt-3 max-w-2xl break-words font-serif text-3xl font-semibold leading-tight tracking-tight text-[#30271f] sm:text-5xl">Benanza Zisuh Denis’ Music Library</h1>
        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-[#65594b] sm:text-base">A personal collection of music, culture and memories — kept close and shared with love.</p>
      </header>
      <MusicLibrary />
      <footer className="mt-12 w-full max-w-3xl border-t border-[#d8c7a9] pt-5 text-center text-xs text-[#837461]">
        <p className="mb-2 tracking-[0.18em] text-[#a15d3f]">◆ ◆ ◆</p>
        <p>A collection made with love, just for Dad.</p>
        <a href="/admin" className="mt-3 inline-block underline decoration-[#c7a77c] underline-offset-4 hover:text-[#8b4b35]">Library administration</a>
      </footer>
    </main>
  );
}
