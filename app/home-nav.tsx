"use client";

import { useEffect, useState } from "react";

export default function HomeNav() {
  const [active, setActive] = useState("");

  useEffect(() => {
    const menu = document.getElementById("carte");
    const info = document.getElementById("infos");
    if (!menu || !info) return;

    function update() {
      const marker = window.innerHeight * 0.35;
      // The last section can be shorter than the viewport.
      const atEnd =
        window.scrollY + window.innerHeight >=
        document.documentElement.scrollHeight - 1;
      if (atEnd || info!.getBoundingClientRect().top <= marker) {
        setActive("infos");
      } else {
        setActive(menu!.getBoundingClientRect().top <= marker ? "carte" : "");
      }
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  return (
    <nav aria-label="Navigation principale">
      <a
        href="#carte"
        aria-current={active === "carte" ? "location" : undefined}
      >
        La carte
      </a>
      <a
        href="#infos"
        aria-current={active === "infos" ? "location" : undefined}
      >
        Infos pratiques
      </a>
    </nav>
  );
}
