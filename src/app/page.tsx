import AudioConverter from "@/components/audio-converter";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-5 py-12 sm:px-6">
      <div className="mb-8 w-full max-w-xl text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-neutral-500">
          Daddy&apos;s Audio Converter
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-neutral-950 sm:text-4xl">
          Your music, ready to take anywhere.
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-neutral-600 sm:text-base">
          Turn a video or audio file on your device into an MP3 you can keep.
        </p>
      </div>
      <AudioConverter />
      <footer className="mt-12 text-center text-xs text-neutral-400">
        Simple, private, and processed on your device.
      </footer>
    </main>
  );
}
