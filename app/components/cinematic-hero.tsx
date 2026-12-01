"use client";

import { useEffect, useRef } from "react";

const TOTAL_FRAMES = 160;

export default function CinematicHero() {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d", { alpha: false });
    if (!section || !canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 760px)").matches;
    const folder = mobile ? "mobile" : "desktop";
    const images: HTMLImageElement[] = new Array(TOTAL_FRAMES);
    const moments = Array.from(section.querySelectorAll<HTMLElement>(".cinematic-moment"));
    let currentFrame = 0;
    let targetFrame = 0;
    let raf = 0;
    let resizeObserver: ResizeObserver | undefined;
    let disposed = false;

    const draw = (index: number) => {
      let image = images[index];
      if (!image?.complete || !image.naturalWidth) {
        const nearby = images.find((candidate) => candidate?.complete && candidate.naturalWidth);
        if (!nearby) return;
        image = nearby;
      }
      const width = canvas.width;
      const height = canvas.height;
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      const drawWidth = image.naturalWidth * scale;
      const drawHeight = image.naturalHeight * scale;
      context.drawImage(image, (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight);
    };

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      draw(currentFrame);
    };

    const updateTarget = () => {
      const rect = section.getBoundingClientRect();
      const travel = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, -rect.top / travel));
      targetFrame = reducedMotion ? 0 : Math.round(progress * (TOTAL_FRAMES - 1));
      moments.forEach((moment) => {
        const start = Number(moment.dataset.start || 0);
        const end = Number(moment.dataset.end || 1);
        moment.classList.toggle("is-active", progress >= start && (progress < end || (end === 1 && progress <= 1)));
      });
      if (reducedMotion) draw(0);
    };

    const animate = () => {
      currentFrame += (targetFrame - currentFrame) * 0.2;
      if (Math.abs(targetFrame - currentFrame) < 0.15) currentFrame = targetFrame;
      draw(Math.round(currentFrame));
      raf = window.requestAnimationFrame(animate);
    };

    const loadFrame = (index: number) => {
      if (index < 0 || index >= TOTAL_FRAMES || images[index]) return;
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        if (!disposed && (index === 0 || Math.abs(index - currentFrame) <= 1)) draw(index);
      };
      image.src = `/media/cinematic/${folder}/f_${String(index + 1).padStart(4, "0")}.webp`;
      images[index] = image;
    };

    loadFrame(0);
    let next = 1;
    const preload = () => {
      if (disposed || next >= TOTAL_FRAMES) return;
      const end = Math.min(next + 5, TOTAL_FRAMES);
      while (next < end) loadFrame(next++);
      window.setTimeout(preload, 70);
    };
    if (!reducedMotion) preload();

    resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    window.addEventListener("resize", resize);
    window.addEventListener("scroll", updateTarget, { passive: true });
    resize();
    updateTarget();
    if (!reducedMotion) raf = window.requestAnimationFrame(animate);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("scroll", updateTarget);
      resizeObserver?.disconnect();
    };
  }, []);

  return (
    <section className="cinematic-hero" id="inicio" ref={sectionRef}>
      <div className="cinematic-sticky">
        <canvas
          className="cinematic-canvas"
          ref={canvasRef}
          role="img"
          aria-label="Cena cinematográfica de uma rua comercial e de pessoas entrando em pequenos estabelecimentos"
        />
        <div className="cinematic-shade" />

        <div className="cinematic-moment cinematic-moment-opening" data-start="0" data-end="0.28">
          <div className="cinematic-original-copy">
            <span className="cinematic-original-kicker">PONTO AMADO</span>
            <h1>Seu comércio. Seus clientes. Mais motivos para voltar.</h1>
            <p>Fidelidade digital feita para aproximar quem compra de quem faz o comércio acontecer.</p>
          </div>
        </div>

        <div className="cinematic-moment cinematic-moment-right" data-start="0.36" data-end="0.66">
          <div className="cinematic-original-panel">
            <p>Um clube de fidelidade com a identidade e as regras do seu estabelecimento.</p>
          </div>
        </div>

        <div className="cinematic-moment cinematic-moment-center" data-start="0.74" data-end="1">
          <div className="cinematic-original-panel cinematic-original-panel-last">
            <p>Reconheça seus clientes e convide-os a voltar.</p>
            <a className="button button-primary" href="#contato">Quero conhecer</a>
          </div>
        </div>

        <div className="cinematic-scroll" aria-hidden="true"><span /> ROLE</div>
      </div>
    </section>
  );
}
