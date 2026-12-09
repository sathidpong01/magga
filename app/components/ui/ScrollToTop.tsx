"use client";

import { useEffect, useState } from "react";
import { ChevronUp } from "lucide-react";
import { Portal } from "@/app/components/ui/primitives";
import { cn } from "@/lib/cn";

export default function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);

  // Show button when page is scrolled down
  const toggleVisibility = () => {
    if (window.scrollY > 300) {
      setIsVisible(true);
    } else {
      setIsVisible(false);
    }
  };

  // Set the top scroll position
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };

  useEffect(() => {
    window.addEventListener("scroll", toggleVisibility);
    return () => {
      window.removeEventListener("scroll", toggleVisibility);
    };
  }, []);

  return (
    <Portal>
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="scroll back to top"
        aria-hidden={!isVisible}
        tabIndex={isVisible ? 0 : -1}
        className={cn(
          "fixed right-4 bottom-[80px] z-[1000] inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full bg-magga-gold text-[#141416] shadow-[0_6px_20px_rgba(0,0,0,0.45)] transition-all duration-200 hover:bg-magga-gold-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-magga-gold-hover md:right-8 md:bottom-8",
          isVisible
            ? "pointer-events-auto scale-100 opacity-100"
            : "pointer-events-none scale-75 opacity-0"
        )}
      >
        <ChevronUp aria-hidden="true" className="h-5 w-5" />
      </button>
    </Portal>
  );
}
