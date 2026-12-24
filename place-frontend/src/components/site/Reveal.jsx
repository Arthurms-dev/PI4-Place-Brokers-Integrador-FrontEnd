import { useEffect, useRef, useState } from "react";

/** `as` troca a tag do invólucro (ex.: "li" dentro de <ol>/<ul>, para a lista continuar válida). */
export default function Reveal({ children, atraso = 0, className = "", as: Tag = "div" }) {
  const ref = useRef(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      setVisivel(true);
      return undefined;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setVisivel(true);
          io.disconnect();
        }
      },
      // Começa um pouco antes de entrar na tela: quem rola rápido não encontra um vão vazio.
      { rootMargin: "0px 0px 160px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref} style={{ animationDelay: `${atraso}ms` }} className={`${visivel ? "animate-fade-in" : "opacity-0"} ${className}`}>
      {children}
    </Tag>
  );
}
