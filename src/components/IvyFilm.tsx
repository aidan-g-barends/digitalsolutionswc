"use client";

import { useEffect, useRef } from "react";
import { useStill } from "./ui";

/**
 * "In motion": Ivy & Hold's scroll film, played by the visitor's scroll.
 *
 * How it works (the same trick as on ivyhold.co.za):
 * - The section is very tall (320vh) and its inner stage is `sticky`, so the stage
 *   stays on screen while you scroll through the section.
 * - We turn "how far through the section are you" into a number from 0 to 1, and
 *   set the video's currentTime to that fraction of its length. Scrolling down plays
 *   the film (the bag comes apart), scrolling up rewinds it.
 * - The video time is eased towards the target each frame, so a fast flick of the
 *   scroll wheel still looks smooth instead of jumping.
 * - Three captions take turns as you go, and a bar shows progress.
 * Reduced motion: the stage shows the still first frame and nothing moves.
 */

const FILM = {
  // Hosted on Ivy & Hold's own Shopify CDN, the same files the live store uses.
  poster: "https://cdn.shopify.com/s/files/1/1010/1066/9848/files/ivyhold-chestnut-scroll-poster.jpg",
  src: "https://cdn.shopify.com/s/files/1/1010/1066/9848/files/ivyhold-chestnut-scroll-v2.mp4",
};

const STEPS = [
  { n: "01", title: "One bag, one light.", text: "The store opens on the Chestnut Flap Tote alone in a spotlight. No clutter, just the leather." },
  { n: "02", title: "Scroll, and it comes apart.", text: "Your scroll drives the film frame by frame: flap, edge and strap float apart so you see how it's made." },
  { n: "03", title: "Back together, ready to buy.", text: "It snaps back into one piece and hands you straight to the shop. Scroll up and it plays in reverse." },
];

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

export default function IvyFilm() {
  const track = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const bar = useRef<HTMLSpanElement>(null);
  const steps = useRef<(HTMLDivElement | null)[]>([]);
  const still = useStill();

  useEffect(() => {
    const t = track.current;
    const v = video.current;
    if (!t || !v || still) return;
    let raf = 0;
    let target = 0; // where the film should be, in seconds
    let shown = 0; // where it is now, eased towards target

    // iPhones only allow seeking after a video has played once: play and pause it silently.
    v.play().then(() => v.pause()).catch(() => {});

    const draw = () => {
      raf = 0;
      const r = t.getBoundingClientRect();
      // 0 when the stage first fills the screen, 1 when we reach the end of the track.
      const p = clamp(-r.top / (r.height - window.innerHeight));
      const d = v.duration || 12;
      target = clamp((p - 0.04) / 0.92) * d;
      shown += (target - shown) * 0.22;
      if (Math.abs(target - shown) < 0.01) shown = target;
      if (v.readyState >= 2 && Math.abs(v.currentTime - shown) > 0.02) v.currentTime = shown;

      if (bar.current) bar.current.style.transform = `scaleX(${p})`;
      // Which caption is active: thirds of the scroll.
      const active = Math.min(STEPS.length - 1, Math.floor(p * STEPS.length));
      steps.current.forEach((el, i) => {
        if (!el) return;
        el.style.opacity = i === active ? "1" : "0.28";
        el.style.transform = i === active ? "translateX(0)" : "translateX(-6px)";
      });
      // Keep easing until the film catches up with the scroll.
      if (shown !== target) raf = requestAnimationFrame(draw);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    v.addEventListener("loadeddata", onScroll);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("loadeddata", onScroll);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [still]);

  return (
    <section
      ref={track}
      aria-label="Ivy & Hold scroll film"
      className={`relative bg-[#0b0908] text-[#f6f1ea] ${still ? "" : "h-[320vh]"}`}
    >
      <div className="sticky top-0 flex min-h-svh items-center overflow-hidden">
        {/* Warm spotlight falling from the top, matching the film's lighting. */}
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_40%_60%_at_68%_0%,rgba(214,170,120,0.2),transparent_70%)]" />

        <div className="relative mx-auto grid w-full max-w-7xl items-center gap-6 px-5 pb-14 pt-20 sm:px-8 lg:grid-cols-12 lg:gap-12">
          <div className="order-2 lg:order-1 lg:col-span-5">
            <p className="annot text-[#d6aa78]">In motion · Ivy &amp; Hold</p>
            <h2 className="display mt-5 text-[clamp(2.2rem,4.6vw,4rem)] leading-[0.95]">
              A product you can <em className="not-italic text-[#d6aa78]">scroll through.</em>
            </h2>
            <div className="mt-8 hidden space-y-6 lg:block">
              {STEPS.map((s, i) => (
                <div
                  key={s.n}
                  ref={(el) => {
                    steps.current[i] = el;
                  }}
                  className="flex gap-5 transition-[opacity,transform] duration-500"
                  style={{ opacity: i === 0 ? 1 : 0.28 }}
                >
                  <span className="annot pt-1 text-[#d6aa78]">{s.n}</span>
                  <div>
                    <p className="text-xl font-semibold">{s.title}</p>
                    <p className="mt-1 max-w-sm leading-relaxed text-[#f6f1ea]/65">{s.text}</p>
                  </div>
                </div>
              ))}
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#f6f1ea]/65 lg:hidden">
              Scroll and the Chestnut Flap Tote comes apart piece by piece, then snaps back together. Scroll up and it
              rewinds.
            </p>
            <a
              href="https://www.ivyhold.co.za/"
              target="_blank"
              rel="noreferrer"
              className="mt-6 inline-flex h-12 items-center gap-3 rounded-[10px] bg-[#f6f1ea] px-6 text-sm font-semibold text-[#100c09] transition-colors hover:bg-[#d6aa78]"
            >
              See it live on ivyhold.co.za <span aria-hidden>↗</span>
            </a>
          </div>

          <div className="order-1 flex justify-center lg:order-2 lg:col-span-7">
            <div className="relative aspect-[9/16] h-[min(44svh,40rem)] lg:h-[min(62svh,40rem)] [mask-image:radial-gradient(ellipse_70%_75%_at_50%_48%,black_55%,transparent_98%)]">
              <video
                ref={video}
                src={FILM.src}
                poster={FILM.poster}
                muted
                playsInline
                preload="auto"
                aria-label="The Chestnut Flap Tote coming apart and back together"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Scroll progress */}
        {!still && (
          <div aria-hidden className="absolute bottom-6 left-1/2 flex -translate-x-1/2 flex-col items-center gap-2">
            <span className="annot text-[#f6f1ea]/45">Scroll</span>
            <span className="h-px w-40 bg-[#f6f1ea]/15">
              <span ref={bar} className="block h-full w-full origin-left scale-x-0 bg-[#d6aa78]" />
            </span>
          </div>
        )}
      </div>
    </section>
  );
}
