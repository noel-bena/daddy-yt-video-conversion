"use client";

import { useEffect, useRef, useState } from "react";
import type { ChangeEvent } from "react";

const MAX_FILE_SIZE = 100 * 1024 * 1024;
const CORE_VERSION = "0.12.10";

type ConversionStatus = "idle" | "loading" | "converting" | "done" | "error";

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function safeBaseName(filename: string) {
  const withoutExtension = filename.replace(/\.[^.]+$/, "");
  return withoutExtension
    .normalize("NFKD")
    .replace(/[^a-zA-Z0-9-_ ]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 80) || "converted-audio";
}

export default function AudioConverter() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ffmpegRef = useRef<import("@ffmpeg/ffmpeg").FFmpeg | null>(null);
  const outputUrlRef = useRef<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<ConversionStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [outputUrl, setOutputUrl] = useState("");
  const [outputName, setOutputName] = useState("");

  useEffect(() => {
    return () => {
      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
      ffmpegRef.current?.terminate();
    };
  }, []);

  function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null;
    setError("");
    setOutputUrl("");
    setOutputName("");
    setProgress(0);
    setStatus("idle");

    if (outputUrlRef.current) {
      URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = null;
    }

    if (!selected) {
      setFile(null);
      return;
    }

    if (selected.size > MAX_FILE_SIZE) {
      setFile(null);
      setError("This file is larger than 100 MB. Choose a smaller file for reliable processing on a phone.");
      event.target.value = "";
      return;
    }

    if (!selected.type.startsWith("audio/") && !selected.type.startsWith("video/")) {
      setFile(null);
      setError("Choose a video or audio file.");
      event.target.value = "";
      return;
    }

    setFile(selected);
  }

  async function convertFile() {
    if (!file || status === "loading" || status === "converting") return;

    setError("");
    setProgress(0);
    setStatus("loading");

    try {
      const { FFmpeg } = await import("@ffmpeg/ffmpeg");
      const { fetchFile, toBlobURL } = await import("@ffmpeg/util");

      let ffmpeg = ffmpegRef.current;
      if (!ffmpeg) {
        ffmpeg = new FFmpeg();
        ffmpeg.on("progress", ({ progress: currentProgress }) => {
          setProgress(Math.max(0, Math.min(99, Math.round(currentProgress * 100))));
        });

        const baseURL = `https://unpkg.com/@ffmpeg/core@${CORE_VERSION}/dist/umd`;
        await ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
        });
        ffmpegRef.current = ffmpeg;
      }

      setStatus("converting");

      const inputExtension = file.name.includes(".")
        ? file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "media"
        : "media";
      const inputName = `input.${inputExtension}`;
      const resultName = "converted.mp3";

      await ffmpeg.writeFile(inputName, await fetchFile(file));
      const exitCode = await ffmpeg.exec([
        "-i", inputName,
        "-vn",
        "-map", "0:a:0",
        "-codec:a", "libmp3lame",
        "-b:a", "192k",
        "-y",
        resultName,
      ]);

      if (exitCode !== 0) {
        throw new Error("FFmpeg could not convert this file. It may not contain an audio track or its format may not be supported.");
      }

      const result = await ffmpeg.readFile(resultName);
      if (typeof result === "string" || result.length === 0) {
        throw new Error("The converted audio file was empty.");
      }

      const audioBytes = result as Uint8Array;
      const audioBuffer = audioBytes.buffer.slice(
        audioBytes.byteOffset,
        audioBytes.byteOffset + audioBytes.byteLength,
      ) as ArrayBuffer;
      const audioBlob = new Blob([audioBuffer], { type: "audio/mpeg" });
      const nextUrl = URL.createObjectURL(audioBlob);
      const nextName = `${safeBaseName(file.name)}.mp3`;

      if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
      outputUrlRef.current = nextUrl;
      setOutputUrl(nextUrl);
      setOutputName(nextName);
      setProgress(100);
      setStatus("done");

      await ffmpeg.deleteFile(inputName).catch(() => undefined);
      await ffmpeg.deleteFile(resultName).catch(() => undefined);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Something went wrong during conversion.";
      setError(message.includes("SharedArrayBuffer")
        ? "Your browser could not start the audio converter. Try the latest version of Safari."
        : message);
      setStatus("error");
    }
  }

  async function saveAudio() {
    if (!outputUrl || !outputName) return;

    const response = await fetch(outputUrl);
    const blob = await response.blob();
    const audioFile = new File([blob], outputName, { type: "audio/mpeg" });

    if (navigator.canShare?.({ files: [audioFile] }) && navigator.share) {
      try {
        await navigator.share({ files: [audioFile], title: outputName });
        return;
      } catch (cause) {
        if (cause instanceof Error && cause.name === "AbortError") return;
      }
    }

    const link = document.createElement("a");
    link.href = outputUrl;
    link.download = outputName;
    link.click();
  }

  const busy = status === "loading" || status === "converting";

  return (
    <section className="w-full max-w-xl">
      <div className="rounded-3xl border border-neutral-200 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-neutral-950 text-white">
            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
              <path d="M9 18V5l12-2v13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx="6" cy="18" r="3" stroke="currentColor" strokeWidth="1.7" />
              <circle cx="18" cy="16" r="3" stroke="currentColor" strokeWidth="1.7" />
            </svg>
          </div>
          <div>
            <h2 className="font-semibold text-neutral-950">Convert a media file</h2>
            <p className="text-sm text-neutral-500">Video or audio to MP3</p>
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="audio/*,video/*"
          onChange={chooseFile}
          className="sr-only"
          aria-label="Choose a video or audio file"
        />

        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={busy}
          className="mt-7 flex min-h-40 w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-neutral-300 bg-neutral-50 px-5 text-center transition hover:border-neutral-500 hover:bg-neutral-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="mb-3 h-8 w-8 text-neutral-500">
            <path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 16.5v2A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5v-2" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-medium text-neutral-900">
            {file ? "Choose a different file" : "Choose a video or audio file"}
          </span>
          <span className="mt-1 text-sm text-neutral-500">Tap to browse your device · Up to 100 MB</span>
        </button>

        {file && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-neutral-50 p-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-neutral-900">{file.name}</p>
              <p className="text-xs text-neutral-500">{formatFileSize(file.size)}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                setFile(null);
                setStatus("idle");
                setOutputUrl("");
                setOutputName("");
                setProgress(0);
                if (fileInputRef.current) fileInputRef.current.value = "";
                if (outputUrlRef.current) URL.revokeObjectURL(outputUrlRef.current);
                outputUrlRef.current = null;
              }}
              disabled={busy}
              className="shrink-0 rounded-lg px-3 py-2 text-sm text-neutral-600 hover:bg-neutral-200 disabled:opacity-50"
            >
              Remove
            </button>
          </div>
        )}

        {busy && (
          <div className="mt-5" aria-live="polite">
            <div className="mb-2 flex justify-between text-sm">
              <span className="font-medium text-neutral-700">
                {status === "loading" ? "Preparing converter…" : "Converting to MP3…"}
              </span>
              <span className="tabular-nums text-neutral-500">{status === "loading" ? " " : `${progress}%`}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-neutral-100">
              <div
                className="h-full rounded-full bg-neutral-900 transition-all"
                style={{ width: status === "loading" ? "25%" : `${progress}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-neutral-500">Keep this page open while the file is processing.</p>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-4 rounded-xl bg-red-50 p-3 text-sm leading-6 text-red-700">
            {error}
          </p>
        )}

        {status === "done" && (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-4" aria-live="polite">
            <div className="flex items-center gap-2 text-sm font-semibold text-emerald-900">
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-5 w-5">
                <path d="m5 12 4 4L19 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Your MP3 is ready
            </div>
            <p className="mt-1 truncate text-sm text-emerald-800">{outputName}</p>
            <audio controls preload="metadata" src={outputUrl} className="mt-3 w-full" />
            <button
              type="button"
              onClick={saveAudio}
              className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
            >
              <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="h-4 w-4">
                <path d="M12 3v12m0 0 4-4m-4 4-4-4M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
              Save MP3
            </button>
            <p className="mt-2 text-center text-xs leading-5 text-emerald-800">
              On iPhone, use the share menu and choose Save to Files.
            </p>
          </div>
        )}

        {file && !busy && status !== "done" && (
          <button
            type="button"
            onClick={convertFile}
            className="mt-5 flex min-h-12 w-full items-center justify-center rounded-xl bg-neutral-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-neutral-800"
          >
            Convert to MP3
          </button>
        )}
      </div>

      <p className="mx-auto mt-4 max-w-md text-center text-xs leading-5 text-neutral-500">
        Files are processed in your browser and are not uploaded to our server. Only convert media you own or have permission to use. YouTube links cannot be extracted here.
      </p>
    </section>
  );
}
