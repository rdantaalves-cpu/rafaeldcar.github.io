import { useEffect, useRef, useState } from "react";

export default function SimulandoDados() {
  const [mensagem, setMensagem] = useState("");
  const temporizadorRef = useRef(null);

  useEffect(() => {
    return () => {
      window.clearTimeout(temporizadorRef.current);
    };
  }, []);

  function buscarDados() {
    window.clearTimeout(temporizadorRef.current);
    setMensagem("Carregando...");

    temporizadorRef.current = window.setTimeout(() => {
      setMensagem("Dados carregados");
      temporizadorRef.current = null;
    }, 2000);
  }

  return (
    <section>
      <button type="button" onClick={buscarDados}>
        Buscar dados
      </button>
      {mensagem && <p role="status">{mensagem}</p>}
    </section>
  );
}
