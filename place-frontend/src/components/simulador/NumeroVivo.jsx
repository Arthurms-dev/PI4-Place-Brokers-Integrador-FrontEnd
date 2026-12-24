import { useEffect, useRef, useState } from "react";
import { reais } from "@/lib/simulador/texto";

/** Valor em reais que corre até o novo número. Quem usa leitor de tela recebe só o valor final. `doZero`: conta desde o zero ao aparecer. */
export function NumeroVivo({ valor, formato = reais, duracao = 450, doZero = false }) {
  const [visivel, setVisivel] = useState(doZero ? 0 : valor);
  const atual = useRef(doZero ? 0 : valor);

  useEffect(() => {
    const origem = atual.current;
    if (origem === valor) return undefined;
    const inicio = performance.now();
    const tempo = window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ? 0 : origem ? duracao : 900;
    let quadro;
    const passo = (agora) => {
      const t = tempo ? Math.min(1, Math.max(0, agora - inicio) / tempo) : 1;
      atual.current = t < 1 ? origem + (valor - origem) * (1 - (1 - t) ** 3) : valor;
      setVisivel(atual.current);
      if (t < 1) quadro = requestAnimationFrame(passo);
    };
    quadro = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(quadro);
  }, [valor, duracao]);

  return (
    <>
      <span className="sr-only">{formato(valor)}</span>
      <span aria-hidden="true">{formato(visivel)}</span>
    </>
  );
}
