import { useEffect, useState } from "react";

/** Largura e altura de um elemento, acompanhando a janela. */
export function useTamanho(ref, inicial = { w: 1200, h: 640 }) {
  const [tamanho, setTamanho] = useState(inicial);
  useEffect(() => {
    if (!ref.current || typeof ResizeObserver === "undefined") return undefined;
    const observador = new ResizeObserver(([{ contentRect }]) => setTamanho({ w: contentRect.width, h: contentRect.height }));
    observador.observe(ref.current);
    return () => observador.disconnect();
  }, [ref]);
  return tamanho;
}
