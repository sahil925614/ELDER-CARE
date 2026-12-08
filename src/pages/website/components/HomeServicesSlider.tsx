import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { HomeService } from "@/features/cms/homeSections";
import { ServiceCard } from "@/components/services/ServiceCard";
import "./HomeServicesSlider.css";

/**
 * Home page "Our services" slider: every service from the catalogue, using the
 * same ServiceCard as the Services page. 3 cards per view on desktop, 2 on tablets,
 * 1 (with the next peeking in) on phones; arrows + swipe.
 */
export function HomeServicesSlider({ services }: { services: HomeService[]; itemLabel?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: false });
  // Auto-play pauses while the visitor hovers, focuses or touches the slider.
  const [paused, setPaused] = useState(false);

  const update = useCallback(() => {
    const el = track.current;
    if (!el) return;
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
  }, []);

  useEffect(() => {
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [update, services.length]);

  const move = useCallback((direction: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>(".home-service-card");
    const step = card ? card.offsetWidth + parseFloat(getComputedStyle(el).columnGap || "20") : el.clientWidth;
    el.scrollBy({ left: direction * step, behavior: "smooth" });
  }, []);

  // Auto-play: one card every 3.5s, back to the start after the last one.
  // Off for visitors who prefer reduced motion and while the tab is hidden.
  useEffect(() => {
    if (paused || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = window.setInterval(() => {
      const el = track.current;
      if (!el || document.hidden) return;
      if (el.scrollWidth <= el.clientWidth + 4) return;
      if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 4) el.scrollTo({ left: 0, behavior: "smooth" });
      else move(1);
    }, 3500);
    return () => window.clearInterval(timer);
  }, [paused, move]);

  return (
    <div
      className="home-services-slider mt-10"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") setPaused(true); }}
      onPointerLeave={(event) => { if (event.pointerType === "mouse") setPaused(false); }}
      onTouchStart={() => setPaused(true)}
      onTouchEnd={() => window.setTimeout(() => setPaused(false), 4000)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => { if (!event.currentTarget.contains(event.relatedTarget)) setPaused(false); }}
    >
      <div ref={track} className="home-services-track" onScroll={update} role="region" aria-label="Our services" tabIndex={0}>
        {services.map((service) => (
          <ServiceCard
            key={service.id}
            className="home-service-card"
            service={{
              id: service.id,
              name: service.name,
              slug: service.slug ?? service.url.replace(/^\/services\//, ""),
              text: service.text,
              icon: service.icon,
              highlights: service.highlights,
            }}
          />
        ))}
      </div>

      {!(edges.start && edges.end) && (
        <div className="home-services-nav">
          <button type="button" onClick={() => move(-1)} disabled={edges.start} aria-label="Previous services">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => move(1)} disabled={edges.end} aria-label="Next services">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
