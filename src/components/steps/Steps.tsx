"use client";

import { useCallback, useEffect, useRef, useState, type MouseEvent, type ReactNode } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { useWakeLock } from "@/hooks/useWakeLock";
import { getItem, setItem, STORAGE_KEYS } from "@/lib/storage";
import { rakahOf, resume, START, stepOf, type SavedTrail, type Trail } from "@/lib/trail";

export interface Screen {
  title: string;
  content: ReactNode;
  // Set where the prayer can go round again: the step the next rakah starts at.
  again?: number;
  // Whether going on from there means getting up as well.
  sitsUp?: boolean;
}

// "Tashahhud (Testimony of Faith in Prayer)" is too long for a key.
const nameOf = (title: string) => title.replace(/\s*\(.*\)$/, "");

// One step at a time, filling the screen, for someone with wet hands or
// standing on a mat. On a touch screen a tap anywhere on the lower half goes on,
// except where there's a choice to make.
export function Steps({ lesson, screens }: { lesson: string; screens: Screen[] }) {
  const t = useTranslations("steps");
  const rtl = useLocale() === "ar";
  const router = useRouter();
  const awake = useWakeLock();
  const [trail, setTrail] = useState<Trail>(START);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  const index = stepOf(trail);
  const { title, content, again, sitsUp } = screens[index];
  const last = index === screens.length - 1;
  const choice = again !== undefined;
  const close = `/learn/${lesson}`;

  const go = useCallback(
    (next: Trail) => {
      moved.current = true;
      setTrail(next);
      const saved = getItem<Record<string, SavedTrail>>(STORAGE_KEYS.steps, {});
      setItem(STORAGE_KEYS.steps, { ...saved, [lesson]: { trail: next, at: Date.now() } });
    },
    [lesson]
  );

  const next = useCallback(() => {
    if (!last) return go([...trail, index + 1]);
    go(START);
    router.push(close);
  }, [close, go, index, last, router, trail]);

  const back = useCallback(() => {
    if (trail.length > 1) go(trail.slice(0, -1));
  }, [go, trail]);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const saved = getItem<Record<string, SavedTrail>>(STORAGE_KEYS.steps, {})[lesson];
      setTrail(resume(saved, Date.now(), screens.length));
    });
    return () => cancelAnimationFrame(frame);
  }, [lesson, screens.length]);

  // A new step is read out and shown from its top, but not on arrival.
  useEffect(() => {
    if (!moved.current) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [trail]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.key === (rtl ? "ArrowLeft" : "ArrowRight") && !choice && !last) next();
      if (event.key === (rtl ? "ArrowRight" : "ArrowLeft")) back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [back, choice, last, next, rtl]);

  const tap = ({ clientY, target }: MouseEvent) => {
    if (choice || last || clientY < window.innerHeight / 2) return;
    if ((target as Element).closest("a, button") || window.getSelection()?.toString()) return;
    if (window.matchMedia("(pointer: coarse)").matches) next();
  };

  const count = { current: index + 1, total: screens.length, rakah: rakahOf(trail) };

  return (
    <div className="steps" onClick={tap}>
      <div className="steps-bar">
        <p>{count.rakah > 1 ? t("countRakah", count) : t("count", count)}</p>
        <Link href={close} className="inline-flex min-h-12 items-center">
          {t("close")}
        </Link>
      </div>

      <section aria-labelledby="step-title" className="steps-screen">
        <h2 id="step-title" ref={heading} tabIndex={-1} className="steps-title">
          {title}
        </h2>
        {content}
        {index === 0 && awake && <p className="steps-foot text-small text-soft">{t("awake")}</p>}
        {last && (
          <p className="steps-foot">
            <button type="button" onClick={() => go(START)} className="action">
              {t("startAgain")}
            </button>
          </p>
        )}
      </section>

      {/* The keys say the takbir too: that's what's in view when someone gets up. */}
      <div className="steps-keys" data-choice={choice || undefined}>
        {choice && (
          <button type="button" className="steps-on" onClick={() => go([...trail, again])}>
            {t("another")}
            <small>{t("standUp")}</small>
          </button>
        )}
        <button type="button" className="steps-back" onClick={back} disabled={trail.length === 1}>
          {t("back")}
        </button>
        <button type="button" className="steps-on steps-next" onClick={next}>
          {last ? t("finish") : choice ? t("onTo", { title: nameOf(screens[index + 1].title) }) : t("next")}
          {sitsUp && <small>{t("sitUp")}</small>}
        </button>
      </div>
    </div>
  );
}
