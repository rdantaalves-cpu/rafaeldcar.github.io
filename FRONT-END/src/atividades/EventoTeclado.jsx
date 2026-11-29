import { useEffect, useState } from "react";

export default function EventoTeclado() {
  const [mensagem, setMensagem] = useState("");

  useEffect(() => {
    function detectarEnter(evento) {
      if (evento.key === "Enter") {
        setMensagem("Voce Apertou Enter.");
      }
    }

    window.addEventListener("keydown", detectarEnter);
    return () => window.removeEventListener("keydown", detectarEnter);
  }, []);

  return <section aria-live="polite">{mensagem && <p>{mensagem}</p>}</section>;
}
