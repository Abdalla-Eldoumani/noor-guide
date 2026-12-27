"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Words } from "@/components/text/Words";
import { fetchSurahAudio } from "@/lib/quran-api";

export interface ReaderVerse {
  verse: number;
  arabic: string;
  drawn: string;
  sounds: string;
  means: string;
}

// Two surahs never play over each other: starting one stops the other.
let stopCurrent: (() => void) | null = null;

// A surah to listen to, read and learn. While it's recited the verse you hear
// stays dark and in the middle of the screen, and the rest fade. Nothing is
// asked of the recitation service until the reader presses play.
export function SurahReader({ surah, verses, helps }: { surah: number; verses: ReaderVerse[]; helps: boolean }) {
  const t = useTranslations("surahs");
  const [playing, setPlaying] = useState<number | null>(null);
  const [status, setStatus] = useState<"idle" | "loading" | "error">("idle");
  const [sounds, setSounds] = useState(true);
  const [means, setMeans] = useState(true);
  const list = useRef<HTMLOListElement>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const urls = useRef<string[] | null>(null);
  const at = useRef({ index: -1, all: false });

  const stop = useCallback(() => {
    audio.current?.pause();
    at.current = { index: -1, all: false };
    setPlaying(null);
  }, []);

  const playAt = useCallback(async (index: number) => {
    const url = urls.current?.[index];
    if (!audio.current || !url) return false;
    audio.current.src = url;
    at.current.index = index;
    try {
      await audio.current.play();
      setPlaying(index);
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    const player = new Audio();
    audio.current = player;
    const onEnded = () => {
      const { index, all } = at.current;
      if (all && index + 1 < (urls.current?.length ?? 0)) void playAt(index + 1);
      else stop();
    };
    player.addEventListener("ended", onEnded);
    return () => {
      player.pause();
      player.removeEventListener("ended", onEnded);
      audio.current = null;
      if (stopCurrent === stop) stopCurrent = null;
    };
  }, [playAt, stop]);

  useEffect(() => {
    if (playing === null) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    list.current?.children[playing]?.scrollIntoView({ block: "center", behavior: still ? "auto" : "smooth" });
  }, [playing]);

  const start = async (index: number, all: boolean) => {
    if (stopCurrent !== stop) stopCurrent?.();
    stopCurrent = stop;
    if (!urls.current) {
      setStatus("loading");
      try {
        urls.current = await fetchSurahAudio(surah);
      } catch {
        setStatus("error");
        return;
      }
    }
    at.current = { index, all };
    if (await playAt(index)) {
      setStatus("idle");
    } else {
      setStatus("error");
      stop();
    }
  };

  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-7 gap-y-2">
        <button type="button" onClick={() => void start(0, true)} className="button">
          {t("playFullSurah")}
        </button>
        {helps && (
          <>
            <button type="button" onClick={() => setSounds(!sounds)} className="action text-small">
              {t(sounds ? "hideSounds" : "showSounds")}
            </button>
            <button type="button" onClick={() => setMeans(!means)} className="action text-small">
              {t(means ? "hideMeans" : "showMeans")}
            </button>
          </>
        )}
      </div>
      <p role="status" className="text-small">
        {status === "loading" && <span className="block pt-3">{t("loadingAudio")}</span>}
        {status === "error" && <span className="block pt-3">{t("audioError")}</span>}
      </p>

      <ol ref={list} className="mt-6 space-y-10">
        {verses.map((verse, index) => {
          const on = playing === index;
          return (
            <li
              key={verse.verse}
              className={`transition-opacity duration-200 motion-reduce:transition-none ${
                playing !== null && !on ? "opacity-30" : ""
              }`}
            >
              <Words
                arabic={verse.arabic}
                drawn={verse.drawn}
                sounds={sounds ? verse.sounds : undefined}
                means={means ? verse.means : undefined}
              />
              <button
                type="button"
                onClick={() => (on ? stop() : void start(index, false))}
                aria-label={t(on ? "pauseVerseAria" : "playVerseAria", { number: verse.verse })}
                className="action mt-1 text-small"
              >
                {t(on ? "stopPlayback" : "play")}
              </button>
            </li>
          );
        })}
      </ol>

      {playing !== null && (
        <div className="playing">
          <button type="button" onClick={stop}>
            {t("stopPlayback")}
          </button>
        </div>
      )}
    </div>
  );
}
