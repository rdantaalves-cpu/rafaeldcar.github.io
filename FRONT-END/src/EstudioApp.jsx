import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  atualizarAtividade,
  consultarSessao,
  criarAtividade,
  encerrarSessao,
  excluirAtividade,
  iniciarSessao,
  listarAtividades,
} from "./api/atividades";
import fotoRafael from "./assets/img/foto-rafael.png";

const TAMANHO_MAXIMO_ARQUIVO = 5 * 1024 * 1024;
const CHAVE_TEMA = "portfolio-tema";
const MATERIAS_SENAI = [
  "BANCO DE DADOS",
  "CODIFICAÇÃO PARA BACKEND",
  "CODIFICAÇÃO PARA FRONTEND",
  "DESENVOLVIMENTO DE API'S",
  "INTERAÇÃO COM API'S",
  "PROJETO DE FRONT-END",
  "TESTES DE BACK-END",
];
const MATERIAS_SESI = ["HUMANAS", "LINGUAGENS", "NATUREZA", "MATEMÁTICA"];
const LINKS_SHAREPOINT_SESI = {
  HUMANAS: "https://sesiedual.sharepoint.com/:o:/s/team_2026-nem-inf-3-020-2-163-173-nem-chs/cgr1KEFP2uDvSr_3Ibhc4RyMEgUCDTL8IjdG1TJVdwz3m2og6g",
  LINGUAGENS: "https://sesiedual.sharepoint.com/:o:/s/team_2026-nem-inf-3-020-2-163-173-nem-lit/cgpdCPjq-C9TSr5JscG0cCRmEgUCRrr5xT3LZ6jLw_7NKQ9uwQ",
  NATUREZA: "https://sesiedual.sharepoint.com/:o:/s/team_2026-nem-inf-3-020-2-163-173-nem-cnt/cgpgqIGMl-ZKToA9br6nNEEWEgUCenuPIp8bxKWpuW6tDdZjnQ",
  "MATEMÁTICA": "https://sesiedual.sharepoint.com/:o:/s/team_2026-nem-inf-3-020-2-163-173-nem-mat/cgpmxf5QyQo3TKLc77fkVisdEgUC4fKhjK_HnDzh2Ifmcl2RIA?classId=5283ae18-5959-493f-9f90-34850a9f0b53&assignmentId=ae9587f8-71b3-483b-b908-6005c193503d&submissionId=5ad88e81-49b7-d25a-10a5-824c30c4695d",
};

function obterTemaInicial() {
  try {
    return window.localStorage.getItem(CHAVE_TEMA) === "light" ? "light" : "dark";
  } catch (erro) {
    console.warn("Não foi possível carregar a preferência de tema.", erro);
    return "dark";
  }
}

const formularioInicial = {
  titulo: "",
  descricao: "",
  disciplina: "",
  tipoEnsino: "",
  unidade: "SENAI",
  periodo: "",
  imagem: "",
  imagemNome: "",
  pdf: "",
  pdfNome: "",
};

function formatarData(data) {
  if (!data) return "";
  const valor = new Date(data);
  return Number.isNaN(valor.getTime())
    ? ""
    : valor.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });
}

function BarraNavegacao({
  autenticado,
  painelAtivo,
  tema,
  aoAlterarTema,
  aoEntrar,
  aoAlternarPainel,
  aoSair,
}) {
  return (
    <div className="barra-site">
      <header className="cabecalho">
        <a className="marca" href="#inicio" aria-label="Raphael Alves, início">
          Raphael Alves<span aria-hidden="true">.</span>
        </a>
        <nav aria-label="Navegação principal">
          {autenticado ? (
            <button className="link-navegacao botao-navegacao" type="button" onClick={aoAlternarPainel}>
              {painelAtivo ? "Ver portfólio" : "Gerenciar atividades"}
            </button>
          ) : (
            <a className="link-navegacao" href="#atividades">Atividades</a>
          )}
          <button
            className="botao-tema"
            type="button"
            aria-label={`Ativar tema ${tema === "dark" ? "claro" : "escuro"}`}
            aria-pressed={tema === "light"}
            onClick={aoAlterarTema}
          >
            <span aria-hidden="true">{tema === "dark" ? "☀" : "◐"}</span>
            {tema === "dark" ? "Claro" : "Escuro"}
          </button>
          {autenticado ? (
            <button className="botao-sessao" type="button" onClick={aoSair}>Sair</button>
          ) : (
            <button className="botao-login" type="button" onClick={aoEntrar} aria-haspopup="dialog">Entrar</button>
          )}
        </nav>
      </header>
    </div>
  );
}

function PerfilCriador({ aoFechar, botaoFotoRef }) {
  const modalRef = useRef(null);

  useEffect(() => {
    const modal = modalRef.current;
    const fecharComTeclado = (evento) => {
      if (evento.key !== "Tab") return;

      const elementosFocaveis = modal.querySelectorAll("button");
      const primeiro = elementosFocaveis[0];
      const ultimo = elementosFocaveis[elementosFocaveis.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };

    modal.querySelector("button")?.focus();
    document.addEventListener("keydown", fecharComTeclado);
    document.body.classList.add("modal-aberto");
    return () => {
      document.removeEventListener("keydown", fecharComTeclado);
      document.body.classList.remove("modal-aberto");
      botaoFotoRef.current?.focus();
    };
  }, [aoFechar, botaoFotoRef]);

  return createPortal(
    <div
      className="sobreposicao-modal"
      onKeyDown={(evento) => {
        if (evento.key === "Escape") {
          evento.preventDefault();
          aoFechar();
        }
      }}
      onMouseDown={(evento) => evento.target === evento.currentTarget && aoFechar()}
    >
      <section className="perfil-modal" ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="titulo-perfil" aria-describedby="descricao-perfil">
        <button className="fechar-modal" type="button" onClick={aoFechar} aria-label="Fechar perfil">
          <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
        <header className="perfil-cabecalho">
          <img src={fotoRafael} alt="" />
          <div>
            <p className="rotulo-secao">Quem está por trás deste portfólio</p>
            <h2 id="titulo-perfil">Raphael Danta Alves Cardozo</h2>
            <p id="descricao-perfil">Estudante do Ensino Médio com formação técnica e profissional na área de Informática.</p>
            <ul className="perfil-etiquetas" aria-label="Formação do criador">
              <li>Ensino Médio · 3º ano</li>
              <li>Informática</li>
              <li>SESI + SENAI</li>
            </ul>
          </div>
        </header>
        <div className="perfil-conteudo">
          <section className="perfil-bloco">
            <h3>Minha formação</h3>
            <p>
              Estou no 3º ano do Ensino Médio, no itinerário técnico e profissional de Informática,
              com estudos no SESI e no SENAI. Minha formação combina conhecimentos de tecnologia
              com as áreas de Linguagens, Matemática, Ciências da Natureza e Ciências Humanas.
            </p>
          </section>
          <section className="perfil-bloco">
            <h3>O que você encontra aqui</h3>
            <p>
              Este portfólio reúne atividades, projetos e registros da minha trajetória escolar.
              Na área de tecnologia, apresento estudos e exercícios de desenvolvimento front-end
              e back-end, APIs, banco de dados, SQL e organização de informações. Também compartilho
              aprendizados e trabalhos desenvolvidos nas matérias do SESI.
            </p>
          </section>
          <section className="perfil-bloco">
            <h3>Como estou aprendendo</h3>
            <p>
              Cada registro mostra um passo do meu processo: compreender os conceitos, praticar,
              revisar o que fiz e conectar os conteúdos com situações e projetos. O acervo inclui
              desde exercícios de programação e consultas a dados até estudos interdisciplinares
              sobre sociedade, cultura, ciência e matemática.
            </p>
          </section>
          <section className="perfil-bloco perfil-destaque">
            <h3>O propósito do portfólio</h3>
            <p>
              Organizar minha produção em um só lugar, acompanhar minha evolução e apresentar
              com clareza o que venho estudando e desenvolvendo durante a formação.
            </p>
          </section>
        </div>
      </section>
    </div>,
    document.body,
  );
}

function Apresentacao() {
  const [perfilAberto, setPerfilAberto] = useState(false);
  const botaoFotoRef = useRef(null);

  return (
    <section className="apresentacao" id="inicio" aria-labelledby="titulo-principal">
      <div className="apresentacao-texto">
        <p className="sobretitulo">Portfólio · Tecnologia da Informação</p>
        <h1 id="titulo-principal"><span className="titulo-destaque">Raphael Danta</span><br />Alves Cardozo</h1>
        <p className="apresentacao-resumo">
          Projetos e atividades desenvolvidos durante minha formação no SESI e no SENAI.
        </p>
        <a className="link-principal" href="#atividades">Ver atividades <span aria-hidden="true">↓</span></a>
      </div>
      <div className="apresentacao-visual">
        <button
          className="apresentacao-foto"
          ref={botaoFotoRef}
          type="button"
          onClick={() => setPerfilAberto(true)}
          aria-label="Conheça o criador: Raphael Danta Alves Cardozo"
          aria-haspopup="dialog"
          aria-expanded={perfilAberto}
        >
          <img src={fotoRafael} alt="" />
          <span className="convite-perfil" aria-hidden="true">Sobre o criador <span>↗</span></span>
        </button>
      </div>
      {perfilAberto ? <PerfilCriador aoFechar={() => setPerfilAberto(false)} botaoFotoRef={botaoFotoRef} /> : null}
    </section>
  );
}

const FRASES_CARROSSEL = [
  "Aprender fazendo",
  "Tecnologia com propósito",
  "Ideias que viram projetos",
  "Criatividade em movimento",
  "Evoluir a cada atividade",
];

const FRASES_CARROSSEL_ADMIN = [
  "Registrar para evoluir",
  "Cada atividade conta",
  "Aprendizados em construção",
  "Ideias que viram prática",
  "Um passo de cada vez",
];

function FaixaCarrossel({
  frases = FRASES_CARROSSEL,
  className = "",
  ariaLabel = "Ideias que representam este portfólio",
}) {
  function renderizarFrases() {
    return frases.map((frase) => (
      <span className="frase-carrossel" key={frase}>
        {frase}
        <span className="frase-carrossel-separador" aria-hidden="true" />
      </span>
    ));
  }

  return (
    <section className={`faixa-carrossel ${className}`.trim()} aria-label={ariaLabel}>
      <div className="faixa-carrossel-janela">
        <div className="faixa-carrossel-trilha">
          <div className="faixa-carrossel-grupo">{renderizarFrases()}</div>
          <div className="faixa-carrossel-grupo" aria-hidden="true">{renderizarFrases()}</div>
          <div className="faixa-carrossel-grupo" aria-hidden="true">{renderizarFrases()}</div>
        </div>
      </div>
    </section>
  );
}

function Filtro({ id, rotulo, valor, aoAlterar, opcoes }) {
  const [aberto, setAberto] = useState(false);
  const [indiceAtivo, setIndiceAtivo] = useState(0);
  const seletorRef = useRef(null);
  const botaoRef = useRef(null);
  const opcoesRef = useRef([]);
  const opcoesComTodas = [{ texto: "Todas", valor: "" }, ...opcoes.map((opcao) => ({ texto: opcao, valor: opcao }))];
  const indiceSelecionado = Math.max(0, opcoesComTodas.findIndex((opcao) => opcao.valor === valor));
  const opcaoSelecionada = opcoesComTodas[indiceSelecionado];
  const rotuloId = `${id}-rotulo`;
  const valorId = `${id}-valor`;
  const listaId = `${id}-opcoes`;

  useEffect(() => {
    if (!aberto) return undefined;
    opcoesRef.current[indiceAtivo]?.focus();

    function fecharAoClicarFora(evento) {
      if (!seletorRef.current?.contains(evento.target)) setAberto(false);
    }

    document.addEventListener("pointerdown", fecharAoClicarFora);
    return () => document.removeEventListener("pointerdown", fecharAoClicarFora);
  }, [aberto, indiceAtivo]);

  function abrir(indice = indiceSelecionado) {
    setIndiceAtivo(indice);
    setAberto(true);
  }

  function tratarTeclaOpcao(evento, indice) {
    if (evento.key === "ArrowDown" || evento.key === "ArrowRight") {
      evento.preventDefault();
      setIndiceAtivo((atual) => (atual + 1) % opcoesComTodas.length);
    } else if (evento.key === "ArrowUp" || evento.key === "ArrowLeft") {
      evento.preventDefault();
      setIndiceAtivo((atual) => (atual - 1 + opcoesComTodas.length) % opcoesComTodas.length);
    } else if (evento.key === "Home") {
      evento.preventDefault();
      setIndiceAtivo(0);
    } else if (evento.key === "End") {
      evento.preventDefault();
      setIndiceAtivo(opcoesComTodas.length - 1);
    } else if (evento.key === "Escape" || evento.key === "Tab") {
      setAberto(false);
      if (evento.key === "Escape") {
        evento.preventDefault();
        botaoRef.current?.focus();
      }
    } else if (evento.key === "Enter" || evento.key === " ") {
      evento.preventDefault();
      aoAlterar(opcoesComTodas[indice].valor);
      setAberto(false);
      botaoRef.current?.focus();
    }
  }

  return (
    <div className="filtro filtro-disciplina">
      <span id={rotuloId}>{rotulo}</span>
      <div className="filtro-seletor" ref={seletorRef}>
        <button
          className="filtro-seletor-botao"
          id={id}
          ref={botaoRef}
          type="button"
          aria-labelledby={`${rotuloId} ${valorId}`}
          aria-haspopup="listbox"
          aria-controls={listaId}
          aria-expanded={aberto}
          onClick={() => (aberto ? setAberto(false) : abrir())}
          onKeyDown={(evento) => {
            if (evento.key === "ArrowDown" || evento.key === "ArrowUp") {
              evento.preventDefault();
              abrir(indiceSelecionado);
            }
          }}
        >
          <span id={valorId}>{opcaoSelecionada.texto}</span>
          <svg className="filtro-seletor-seta" aria-hidden="true" viewBox="0 0 20 20">
            <path d="m5 7.5 5 5 5-5" />
          </svg>
        </button>
        {aberto ? (
          <div className="filtro-seletor-lista" id={listaId} role="listbox" aria-labelledby={rotuloId}>
            {opcoesComTodas.map((opcao, indice) => (
              <div
                className={`filtro-seletor-opcao${opcao.valor === valor ? " selecionada" : ""}`}
                id={`${listaId}-${indice}`}
                key={opcao.valor || "todas"}
                ref={(elemento) => { opcoesRef.current[indice] = elemento; }}
                role="option"
                aria-selected={opcao.valor === valor}
                tabIndex={-1}
                onClick={() => {
                  aoAlterar(opcao.valor);
                  setAberto(false);
                  botaoRef.current?.focus();
                }}
                onKeyDown={(evento) => tratarTeclaOpcao(evento, indice)}
              >
                <span>{opcao.texto}</span>
                {opcao.valor === valor ? <span className="filtro-seletor-check" aria-hidden="true">✓</span> : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FiltroUnidade({ valor, aoAlterar }) {
  const opcoes = [
    { texto: "Todas", valor: "" },
    { texto: "SESI", valor: "SESI" },
    { texto: "SENAI", valor: "SENAI" },
  ];
  const indiceSelecionado = Math.max(0, opcoes.findIndex((opcao) => opcao.valor === valor));

  return (
    <div className="filtro filtro-unidade">
      <span id="rotulo-filtro-unidade">Unidade</span>
      <div
        className="opcoes-unidade"
        role="group"
        aria-labelledby="rotulo-filtro-unidade"
        style={{ "--deslocamento-gota": `calc(${indiceSelecionado * 100}% + ${indiceSelecionado * 4}px)` }}
      >
        <span className="opcoes-unidade-indicador" aria-hidden="true" />
        {opcoes.map((opcao) => (
          <button
            className={valor === opcao.valor ? "opcao-unidade selecionada" : "opcao-unidade"}
            type="button"
            key={opcao.texto}
            aria-pressed={valor === opcao.valor}
            onClick={() => aoAlterar(opcao.valor)}
          >
            {opcao.texto}
          </button>
        ))}
      </div>
    </div>
  );
}

function AtividadeCard({ atividade, aoAbrir, variante }) {
  const materia = atividade.disciplina?.nome_materia;
  const periodo = atividade.periodo || formatarData(atividade.data_criacao);
  const linkSharePoint = atividade.unidade === "SESI" ? LINKS_SHAREPOINT_SESI[materia] : null;
  return (
    <article className={`atividade atividade-${variante}`}>
      {atividade.imagem ? (
        <img className="atividade-imagem" src={atividade.imagem} alt={`Imagem da atividade: ${atividade.titulo}`} loading="lazy" />
      ) : null}
      <div className="atividade-corpo">
        <div className="atividade-metadados">
          {atividade.unidade ? <span>{atividade.unidade}</span> : null}
          {materia ? <span>{materia}</span> : null}
          {periodo ? <time>{periodo}</time> : null}
        </div>
        <h3>{atividade.titulo}</h3>
        <p>{atividade.descricao}</p>
        <div className="acoes-atividade">
          <button type="button" className="link-detalhes" onClick={(evento) => aoAbrir(atividade, evento.currentTarget.closest(".atividade"), variante)}>
            Ver atividade <span aria-hidden="true">↗</span>
          </button>
          {linkSharePoint ? (
            <a className="link-detalhes link-sharepoint" href={linkSharePoint} target="_blank" rel="noopener noreferrer">
              Caderno no SharePoint <span aria-hidden="true">↗</span>
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function SecaoAtividades({ atividades, carregando, erro, aoTentarNovamente, aoAbrir }) {
  const [busca, setBusca] = useState("");
  const [unidade, setUnidade] = useState("");
  const [disciplina, setDisciplina] = useState("");

  const opcoesDisciplina = unidade === "SENAI"
    ? MATERIAS_SENAI
    : unidade === "SESI"
      ? MATERIAS_SESI
      : [...MATERIAS_SENAI, ...MATERIAS_SESI];

  const filtradas = atividades.filter((atividade) => {
    const texto = `${atividade.titulo || ""} ${atividade.descricao || ""} ${atividade.disciplina?.nome_materia || ""}`.toLocaleLowerCase("pt-BR");
    return (!busca || texto.includes(busca.trim().toLocaleLowerCase("pt-BR")))
      && (!unidade || atividade.unidade === unidade)
      && (!disciplina || atividade.disciplina?.nome_materia === disciplina);
  });

  return (
    <section className="secao-atividades" id="atividades" aria-labelledby="titulo-atividades">
      <div className="cabecalho-secao">
        <h2 id="titulo-atividades">Atividades</h2>
        {atividades.length > 0 ? (
          <p className="contador-atividades">
            {filtradas.length} {filtradas.length === 1 ? "registro" : "registros"}
          </p>
        ) : null}
      </div>

      {atividades.length > 0 ? (
        <div className="filtros" aria-label="Filtros de atividades">
          <FiltroUnidade
            valor={unidade}
            aoAlterar={(valor) => {
              setUnidade(valor);
              setDisciplina("");
            }}
          />
          <label className="filtro filtro-busca" htmlFor="busca-atividades">
            <span>Buscar</span>
            <input id="busca-atividades" type="search" value={busca} onChange={(evento) => setBusca(evento.target.value)} placeholder="Título, descrição ou disciplina" />
          </label>
          <Filtro id="filtro-disciplina" rotulo="Disciplina" valor={disciplina} aoAlterar={setDisciplina} opcoes={opcoesDisciplina} />
        </div>
      ) : null}

      {carregando ? (
        <p className="estado-carregamento" role="status">Carregando atividades…</p>
      ) : erro ? (
        <div className="estado-vazio" role="alert">
          <h3>Não foi possível carregar as atividades.</h3>
          <p>Verifique sua conexão e tente novamente.</p>
          <button className="botao-contorno" type="button" onClick={aoTentarNovamente}>Tentar novamente</button>
        </div>
      ) : atividades.length === 0 ? (
        <div className="estado-vazio"><h3>As atividades aparecerão aqui.</h3></div>
      ) : filtradas.length === 0 ? (
        <div className="estado-vazio"><h3>Nenhuma atividade corresponde aos filtros.</h3><p>Altere a busca ou selecione outras opções para ver os registros.</p></div>
      ) : (
        <div className="lista-atividades">
          {filtradas.map((atividade, indice) => {
            const variante = indice % 4 === 1 ? "verde" : indice % 4 === 2 ? "escuro" : indice % 4 === 3 ? "verde-sombra" : "padrao";
            return <AtividadeCard key={atividade.id} atividade={atividade} variante={variante} aoAbrir={aoAbrir} />;
          })}
        </div>
      )}
    </section>
  );
}

function DetalheAtividade({ atividade, origem, variante, aoFechar, focoAnteriorRef }) {
  const modalRef = useRef(null);
  const [entradaIniciada, setEntradaIniciada] = useState(false);

  useLayoutEffect(() => {
    if (!atividade) return;
    const modal = modalRef.current;
    const modalRect = modal.getBoundingClientRect();
    const origemRect = origem;
    const deslocamentoX = origemRect
      ? origemRect.left + origemRect.width / 2 - (modalRect.left + modalRect.width / 2)
      : 0;
    const deslocamentoY = origemRect
      ? origemRect.top + origemRect.height / 2 - (modalRect.top + modalRect.height / 2)
      : 18;
    const escala = origemRect
      ? Math.min(origemRect.width / modalRect.width, origemRect.height / modalRect.height)
      : 0.94;

    modal.style.setProperty("--entrada-x", `${deslocamentoX}px`);
    modal.style.setProperty("--entrada-y", `${deslocamentoY}px`);
    modal.style.setProperty("--entrada-escala", `${escala}`);
    setEntradaIniciada(true);
  }, [atividade, origem]);

  useEffect(() => {
    if (!atividade) return undefined;
    const modal = modalRef.current;
    const fecharComEscape = (evento) => {
      if (evento.key === "Escape") {
        evento.preventDefault();
        aoFechar(null);
        return;
      }
      if (evento.key !== "Tab") return;

      const elementosFocaveis = modal.querySelectorAll("button, a[href]");
      const primeiro = elementosFocaveis[0];
      const ultimo = elementosFocaveis[elementosFocaveis.length - 1];
      if (evento.shiftKey && document.activeElement === primeiro) {
        evento.preventDefault();
        ultimo.focus();
      } else if (!evento.shiftKey && document.activeElement === ultimo) {
        evento.preventDefault();
        primeiro.focus();
      }
    };
    modal.querySelector("button")?.focus();
    document.addEventListener("keydown", fecharComEscape);
    document.body.classList.add("modal-aberto");
    return () => {
      document.removeEventListener("keydown", fecharComEscape);
      document.body.classList.remove("modal-aberto");
      focoAnteriorRef.current?.focus();
      focoAnteriorRef.current = null;
    };
  }, [atividade, aoFechar, focoAnteriorRef]);

  if (!atividade) return null;
  const linkSharePoint = atividade.unidade === "SESI"
    ? LINKS_SHAREPOINT_SESI[atividade.disciplina?.nome_materia]
    : null;
  return (
    <div
      className={`sobreposicao-modal${entradaIniciada ? " sobreposicao-modal-entrando" : " sobreposicao-modal-preparando"}`}
      onMouseDown={(evento) => evento.target === evento.currentTarget && aoFechar(null)}
    >
      <section className={`detalhe-modal detalhe-modal-${variante}${atividade.imagem ? " detalhe-modal-com-imagem" : ""}${entradaIniciada ? " detalhe-modal-entrando" : " detalhe-modal-preparando"}`} ref={modalRef} role="dialog" aria-modal="true" aria-labelledby="titulo-detalhe">
        <button className="fechar-modal" type="button" onClick={() => aoFechar(null)} aria-label="Fechar detalhes">
          <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
        {atividade.imagem ? <img className="detalhe-imagem" src={atividade.imagem} alt={`Imagem da atividade: ${atividade.titulo}`} /> : null}
        <div className="detalhe-corpo">
          <div className="atividade-metadados detalhe-metadados">
            {atividade.unidade ? <span>{atividade.unidade}</span> : null}
            {atividade.disciplina?.nome_materia ? <span>{atividade.disciplina.nome_materia}</span> : null}
            {atividade.periodo ? <time>{atividade.periodo}</time> : null}
          </div>
          <h2 id="titulo-detalhe">{atividade.titulo}</h2>
          <p className="detalhe-descricao">{atividade.descricao}</p>
          {atividade.data_criacao ? <p className="data-criacao">Publicado em {formatarData(atividade.data_criacao)}</p> : null}
          <div className="links-arquivos">
            {linkSharePoint ? <a href={linkSharePoint} target="_blank" rel="noopener noreferrer">Abrir caderno no SharePoint</a> : null}
            {atividade.imagem ? <a href={atividade.imagem} target="_blank" rel="noopener noreferrer">Abrir imagem</a> : null}
            {atividade.pdf ? <a href={atividade.pdf} target="_blank" rel="noopener noreferrer">Abrir PDF</a> : null}
            {!atividade.imagem && !atividade.pdf ? <span>Nenhum arquivo anexado.</span> : null}
          </div>
        </div>
      </section>
    </div>
  );
}

function FormularioAtividade({ atividadeEmEdicao, aoSalvar, aoCancelarEdicao }) {
  const formularioRef = useRef(null);
  const [formulario, setFormulario] = useState(formularioInicial);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [salvando, setSalvando] = useState(false);
  const [arquivosPendentes, setArquivosPendentes] = useState(0);

  useEffect(() => {
    if (!atividadeEmEdicao) {
      setFormulario(formularioInicial);
      formularioRef.current?.reset();
      return;
    }

    setFormulario({
      titulo: atividadeEmEdicao.titulo || "",
      descricao: atividadeEmEdicao.descricao || "",
      disciplina: atividadeEmEdicao.disciplina?.nome_materia || "",
      tipoEnsino: atividadeEmEdicao.disciplina?.tipo_ensino || "",
      unidade: atividadeEmEdicao.unidade || "SENAI",
      periodo: atividadeEmEdicao.periodo || "",
      imagem: atividadeEmEdicao.imagem || "",
      imagemNome: atividadeEmEdicao.imagem ? "Imagem atual anexada" : "",
      pdf: atividadeEmEdicao.pdf || "",
      pdfNome: atividadeEmEdicao.pdf ? "PDF atual anexado" : "",
    });
    setErro("");
    setSucesso("");
    formularioRef.current?.reset();
  }, [atividadeEmEdicao]);

  function atualizarCampo(evento) {
    const { name, value } = evento.target;
    setFormulario((atual) => ({
      ...atual,
      [name]: value,
      ...(name === "unidade" && value === "SENAI" ? { disciplina: "" } : {}),
      ...(name === "unidade" && value === "SESI" ? { disciplina: "" } : {}),
    }));
  }

  function atualizarArquivo(evento) {
    const { name, files } = evento.target;
    const arquivo = files?.[0];
    setErro("");
    setSucesso("");
    if (!arquivo) return;

    const tiposImagemValidos = ["image/jpeg", "image/png", "image/gif", "image/webp"];
    const tipoValido = name === "imagem"
      ? tiposImagemValidos.includes(arquivo.type)
      : arquivo.type === "application/pdf";
    if (!tipoValido) {
      setErro(name === "imagem" ? "Selecione um arquivo de imagem válido." : "Selecione um arquivo PDF válido.");
      evento.target.value = "";
      return;
    }
    if (arquivo.size > TAMANHO_MAXIMO_ARQUIVO) {
      setErro("Cada arquivo deve ter no máximo 5 MB.");
      evento.target.value = "";
      return;
    }

    setArquivosPendentes((quantidade) => quantidade + 1);
    const leitor = new FileReader();
    leitor.onload = () => {
      setFormulario((atual) => ({ ...atual, [name]: leitor.result, [`${name}Nome`]: arquivo.name }));
      setArquivosPendentes((quantidade) => quantidade - 1);
    };
    leitor.onerror = () => {
      setErro("Não foi possível ler o arquivo selecionado.");
      setArquivosPendentes((quantidade) => quantidade - 1);
    };
    leitor.readAsDataURL(arquivo);
  }

  async function enviarFormulario(evento) {
    evento.preventDefault();
    setErro("");
    setSucesso("");
    setSalvando(true);
    try {
      const payload = {
        titulo: formulario.titulo.trim(),
        descricao: formulario.descricao.trim(),
        disciplina: formulario.disciplina.trim()
          ? { nome_materia: formulario.disciplina.trim(), tipo_ensino: formulario.tipoEnsino.trim() || null }
          : null,
        unidade: formulario.unidade,
        periodo: formulario.periodo.trim() || null,
        imagem: formulario.imagem || null,
        pdf: formulario.pdf || null,
      };
      const atividade = atividadeEmEdicao
        ? await atualizarAtividade(atividadeEmEdicao.id, payload)
        : await criarAtividade(payload);
      aoSalvar(atividade);
      if (atividadeEmEdicao) {
        setSucesso("Atividade atualizada com sucesso.");
      } else {
        setFormulario(formularioInicial);
        formularioRef.current?.reset();
        setSucesso("Atividade cadastrada com sucesso.");
      }
    } catch (falha) {
      setErro(falha.message || "Não foi possível salvar a atividade.");
    } finally {
      setSalvando(false);
    }
  }

  return (
    <section className="secao-cadastro" id="cadastro" aria-labelledby="titulo-cadastro">
      <div className="cadastro-introducao">
        <p className="rotulo-secao">{atividadeEmEdicao ? "Editando registro" : "Novo registro"}</p>
        <h2 id="titulo-cadastro">{atividadeEmEdicao ? "Editar atividade" : "Adicionar atividade"}</h2>
        <p>{atividadeEmEdicao ? "Atualize os dados da atividade. Os arquivos atuais serão mantidos se você não selecionar substitutos." : "Compartilhe um trabalho desenvolvido no SESI ou no SENAI. Preencha as informações e anexe os arquivos que ajudam a apresentar sua atividade."}</p>
      </div>
      <form className="formulario" ref={formularioRef} onSubmit={enviarFormulario}>
        <div className="formulario-cabecalho campo-largo">
          <span className="formulario-etapa">Registro</span>
          <h3>{atividadeEmEdicao ? "Atualize as informações" : "Informações da atividade"}</h3>
          <p>Os campos marcados como obrigatórios precisam ser preenchidos.</p>
        </div>
        <label className="campo campo-largo" htmlFor="titulo-atividade">
          <span className="campo-cabecalho">
            <span>Título</span>
            <span className="campo-obrigatorio">Obrigatório</span>
          </span>
          <input id="titulo-atividade" name="titulo" value={formulario.titulo} onChange={atualizarCampo} placeholder="Ex.: Desenvolvimento de uma API de tarefas" required maxLength="140" />
        </label>
        <div className="grupo-campos campo-largo">
          <div className="formulario-cabecalho campo-largo">
            <span className="formulario-etapa">Contexto</span>
            <h3>Onde e quando aconteceu?</h3>
            <p>Organize a atividade por unidade, matéria e período.</p>
          </div>
          <label className="campo" htmlFor="unidade-atividade">
            Unidade
            <select id="unidade-atividade" name="unidade" value={formulario.unidade} onChange={atualizarCampo}><option value="SENAI">SENAI</option><option value="SESI">SESI</option></select>
          </label>
          <label className="campo" htmlFor="disciplina-atividade">
            <span className="campo-cabecalho">
              <span>Disciplina</span>
              <span className="campo-obrigatorio">Obrigatório</span>
            </span>
            <select id="disciplina-atividade" name="disciplina" value={formulario.disciplina} onChange={atualizarCampo} required>
              <option value="">Selecione uma matéria</option>
              {(formulario.unidade === "SENAI" ? MATERIAS_SENAI : MATERIAS_SESI).map((materia) => (
                <option value={materia} key={materia}>{materia}</option>
              ))}
            </select>
          </label>
          <label className="campo" htmlFor="periodo-atividade">
            <span className="campo-cabecalho">
              <span>Período</span>
              <span className="campo-opcional">Opcional</span>
            </span>
            <input id="periodo-atividade" name="periodo" value={formulario.periodo} onChange={atualizarCampo} placeholder="Ex.: Agosto / 2026" maxLength="60" />
          </label>
          <label className="campo" htmlFor="tipo-ensino-atividade">
            <span className="campo-cabecalho">
              <span>Tipo de ensino</span>
              <span className="campo-opcional">Opcional</span>
            </span>
            <input id="tipo-ensino-atividade" name="tipoEnsino" value={formulario.tipoEnsino} onChange={atualizarCampo} placeholder="Ex.: Ensino Médio" maxLength="80" />
          </label>
        </div>
        <label className="campo campo-largo campo-descricao" htmlFor="descricao-atividade">
          <span className="campo-cabecalho">
            <span>Descrição</span>
            <span className="campo-obrigatorio">Obrigatório</span>
          </span>
          <textarea id="descricao-atividade" name="descricao" value={formulario.descricao} onChange={atualizarCampo} placeholder="Conte o que foi desenvolvido, quais conhecimentos foram aplicados e o que você aprendeu." required rows="5" maxLength="3000" />
          <span className="contador-caracteres" aria-live="polite">{formulario.descricao.length} / 3000 caracteres</span>
        </label>
        <div className="formulario-cabecalho campo-largo formulario-anexos-cabecalho">
          <span className="formulario-etapa">Materiais</span>
          <h3>Adicione arquivos</h3>
          <p>Imagem e PDF são opcionais. Cada arquivo pode ter até 5 MB.</p>
        </div>
        <label className="campo campo-arquivo" htmlFor="imagem-atividade">
          <span className="campo-cabecalho">
            <span>Imagem</span>
            <span className="campo-opcional">opcional</span>
          </span>
          <span className="arquivo-dropzone">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path d="M12 15V4m0 0L8 8m4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
            </svg>
            <span className="arquivo-nome">{formulario.imagemNome || "Escolha uma imagem"}</span>
            <span className="arquivo-ajuda">{formulario.imagemNome ? "Imagem pronta para publicação" : "JPG, PNG, GIF ou WebP"}</span>
            <span className="arquivo-botao">{formulario.imagemNome ? "Trocar imagem" : "Selecionar imagem"}</span>
            <input id="imagem-atividade" name="imagem" type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={atualizarArquivo} />
          </span>
        </label>
        <label className="campo campo-arquivo" htmlFor="pdf-atividade">
          <span className="campo-cabecalho">
            <span>Documento PDF</span>
            <span className="campo-opcional">opcional</span>
          </span>
          <span className="arquivo-dropzone">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
              <path d="M12 15V4m0 0L8 8m4-4 4 4M5 14v4a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-4" />
            </svg>
            <span className="arquivo-nome">{formulario.pdfNome || "Escolha um documento"}</span>
            <span className="arquivo-ajuda">{formulario.pdfNome ? "Documento pronto para publicação" : "Somente arquivos PDF"}</span>
            <span className="arquivo-botao">{formulario.pdfNome ? "Trocar PDF" : "Selecionar PDF"}</span>
            <input id="pdf-atividade" name="pdf" type="file" accept="application/pdf" onChange={atualizarArquivo} />
          </span>
        </label>
        {erro ? <p className="mensagem-formulario mensagem-erro" role="alert">{erro}</p> : null}
        {sucesso ? <p className="mensagem-formulario mensagem-sucesso" role="status">{sucesso}</p> : null}
        <div className="campo-largo acao-formulario">
          <p>{atividadeEmEdicao ? "As alterações serão aplicadas à atividade publicada." : "Revise os dados antes de publicar. Sua atividade aparecerá na lista do portfólio."}</p>
          <div className="acoes-formulario">
            {atividadeEmEdicao ? (
              <button className="botao-cancelar-edicao" type="button" onClick={aoCancelarEdicao} disabled={salvando || arquivosPendentes > 0}>
                Cancelar
              </button>
            ) : null}
            <button className="botao-principal" type="submit" disabled={salvando || arquivosPendentes > 0}>
              {arquivosPendentes > 0 ? "Lendo arquivo…" : salvando ? atividadeEmEdicao ? "Atualizando…" : "Publicando…" : atividadeEmEdicao ? "Salvar alterações" : "Publicar atividade"}
              <span aria-hidden="true">{atividadeEmEdicao ? "✓" : "↗"}</span>
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}

function GerenciarAtividades({ atividades, aoEditar, aoExcluir }) {
  const [excluindoId, setExcluindoId] = useState(null);
  const [erro, setErro] = useState("");

  async function excluir(atividade) {
    if (!window.confirm(`Excluir "${atividade.titulo}"? Essa ação não pode ser desfeita.`)) return;

    setErro("");
    setExcluindoId(atividade.id);
    try {
      await aoExcluir(atividade.id);
    } catch (falha) {
      setErro(falha.message || "Não foi possível excluir a atividade.");
    } finally {
      setExcluindoId(null);
    }
  }

  return (
    <section className="admin-lista" aria-labelledby="titulo-gerenciar-atividades">
      <FaixaCarrossel
        frases={FRASES_CARROSSEL_ADMIN}
        className="faixa-carrossel-admin"
        ariaLabel="Mensagens sobre os registros e aprendizados"
      />
      <div className="cabecalho-secao">
        <div>
          <p className="rotulo-secao">Acervo publicado</p>
          <h2 id="titulo-gerenciar-atividades">Gerenciar atividades</h2>
        </div>
        <p className="contador-atividades">{atividades.length} {atividades.length === 1 ? "atividade" : "atividades"}</p>
      </div>
      {erro ? <p className="mensagem-formulario mensagem-erro" role="alert">{erro}</p> : null}
      {atividades.length === 0 ? (
        <div className="estado-vazio"><h3>Nenhuma atividade cadastrada.</h3></div>
      ) : (
        <ul className="lista-admin-atividades">
          {atividades.map((atividade) => (
            <li className="admin-atividade" key={atividade.id}>
              <div className="admin-atividade-info">
                <h3>{atividade.titulo}</h3>
                <p>{[atividade.unidade, atividade.disciplina?.nome_materia, atividade.periodo].filter(Boolean).join(" · ")}</p>
              </div>
              <div className="acoes-admin-atividade">
                <button
                  className="botao-editar-atividade"
                  type="button"
                  onClick={() => aoEditar(atividade)}
                  disabled={excluindoId !== null}
                  aria-label={`Editar ${atividade.titulo}`}
                >
                  Editar
                </button>
                <button
                  className="botao-excluir-atividade"
                  type="button"
                  onClick={() => excluir(atividade)}
                  disabled={excluindoId === atividade.id}
                  aria-label={`Excluir ${atividade.titulo}`}
                >
                  {excluindoId === atividade.id ? "Excluindo…" : "Excluir"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function PainelAdministracao({ atividades, aoSalvar, aoExcluir }) {
  const [atividadeEmEdicao, setAtividadeEmEdicao] = useState(null);

  function iniciarEdicao(atividade) {
    setAtividadeEmEdicao(atividade);
    requestAnimationFrame(() => {
      document.getElementById("cadastro")?.scrollIntoView({ behavior: "smooth", block: "start" });
      document.getElementById("titulo-atividade")?.focus({ preventScroll: true });
    });
  }

  function cancelarEdicao() {
    setAtividadeEmEdicao(null);
  }

  function salvarAtividade(atividade) {
    if (atividadeEmEdicao) {
      aoSalvar(atividade, true);
      setAtividadeEmEdicao(null);
      return;
    }
    aoSalvar(atividade, false);
  }

  async function excluirAtividade(id) {
    await aoExcluir(id);
    if (atividadeEmEdicao?.id === id) setAtividadeEmEdicao(null);
  }

  return (
    <section className="painel-administracao" aria-labelledby="titulo-painel">
      <header className="admin-boas-vindas">
        <div className="admin-boas-vindas-texto">
          <p className="sobretitulo">Área do autor</p>
          <h1 id="titulo-painel">Painel de atividades</h1>
          <p>Cadastre novos trabalhos e organize as atividades já publicadas no portfólio.</p>
        </div>
        <div className="admin-resumo" aria-label={`${atividades.length} atividades publicadas`}>
          <strong>{atividades.length}</strong>
          <span>{atividades.length === 1 ? "atividade publicada" : "atividades publicadas"}</span>
        </div>
      </header>
      <FormularioAtividade
        atividadeEmEdicao={atividadeEmEdicao}
        aoSalvar={salvarAtividade}
        aoCancelarEdicao={cancelarEdicao}
      />
      <GerenciarAtividades atividades={atividades} aoEditar={iniciarEdicao} aoExcluir={excluirAtividade} />
    </section>
  );
}

function ModalLogin({ aberto, aoFechar, aoEntrar }) {
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const emailRef = useRef(null);

  useEffect(() => {
    if (!aberto) return undefined;
    const fecharComEscape = (evento) => {
      if (evento.key === "Escape") aoFechar();
    };
    emailRef.current?.focus();
    document.addEventListener("keydown", fecharComEscape);
    return () => document.removeEventListener("keydown", fecharComEscape);
  }, [aberto, aoFechar]);

  if (!aberto) return null;

  async function enviar(evento) {
    evento.preventDefault();
    setErro("");
    setEnviando(true);
    try {
      await aoEntrar({ email, senha });
      setSenha("");
    } catch (falha) {
      setErro(falha.message || "Não foi possível entrar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="sobreposicao-modal" onMouseDown={(evento) => evento.target === evento.currentTarget && aoFechar()}>
      <section className="detalhe-modal modal-login" role="dialog" aria-modal="true" aria-labelledby="titulo-login">
        <button className="fechar-modal" type="button" onClick={aoFechar} aria-label="Fechar login">
          <svg aria-hidden="true" viewBox="0 0 24 24" focusable="false"><path d="m6 6 12 12M18 6 6 18" /></svg>
        </button>
        <div className="detalhe-corpo">
          <p className="rotulo-secao">Área do autor</p>
          <h2 id="titulo-login">Entrar</h2>
          <p className="login-descricao">Acesso reservado para cadastrar atividades no portfólio.</p>
          <form className="formulario-login" onSubmit={enviar}>
            <label className="campo" htmlFor="login-email">
              E-mail
              <input ref={emailRef} id="login-email" type="text" inputMode="email" autoCapitalize="none" spellCheck="false" autoComplete="username" value={email} onChange={(evento) => setEmail(evento.target.value)} required />
            </label>
            <label className="campo" htmlFor="login-senha">
              Senha
              <input id="login-senha" type="password" autoComplete="current-password" value={senha} onChange={(evento) => setSenha(evento.target.value)} required />
            </label>
            {erro ? <p className="mensagem-formulario mensagem-erro" role="alert">{erro}</p> : null}
            <button className="botao-principal" type="submit" disabled={enviando}>{enviando ? "Entrando…" : "Entrar"}</button>
          </form>
        </div>
      </section>
    </div>
  );
}

function Rodape() {
  return (
    <footer className="rodape">
      <div className="rodape-info">
        <p>Raphael Danta Alves Cardozo <span>·</span> © {new Date().getFullYear()}</p>
        <nav className="rodape-contatos" aria-label="Contato">
          <a href="mailto:r.dantaalves@gmail.com">E-mail</a>
          <a href="https://github.com/rdantaalves-cpu" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span></a>
        </nav>
      </div>
      <a className="rodape-voltar" href="#inicio">Voltar ao início <span aria-hidden="true">↑</span></a>
    </footer>
  );
}

export default function EstudioApp() {
  const [tema, setTema] = useState(obterTemaInicial);
  const [atividades, setAtividades] = useState([]);
  const [atividadeSelecionada, setAtividadeSelecionada] = useState(null);
  const [origemAtividade, setOrigemAtividade] = useState(null);
  const [varianteAtividade, setVarianteAtividade] = useState("padrao");
  const focoAnteriorRef = useRef(null);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregamento, setErroCarregamento] = useState(false);
  const [tentativa, setTentativa] = useState(0);
  const [autenticado, setAutenticado] = useState(false);
  const [painelAtivo, setPainelAtivo] = useState(false);
  const [verificandoSessao, setVerificandoSessao] = useState(true);
  const [loginAberto, setLoginAberto] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = tema;
    try {
      window.localStorage.setItem(CHAVE_TEMA, tema);
    } catch (erro) {
      console.warn("Não foi possível salvar a preferência de tema.", erro);
    }
  }, [tema]);

  useEffect(() => {
    const movimentoReduzido = window.matchMedia("(prefers-reduced-motion: reduce)");
    const ponteiroPreciso = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (movimentoReduzido.matches || !ponteiroPreciso.matches) return undefined;

    let quadroPendente = 0;
    let ultimaPosicao = null;
    const atualizarBrilho = () => {
      quadroPendente = 0;
      if (!ultimaPosicao) return;
      document.documentElement.style.setProperty("--cursor-glow-x", `${ultimaPosicao.x}px`);
      document.documentElement.style.setProperty("--cursor-glow-y", `${ultimaPosicao.y}px`);
      document.documentElement.style.setProperty("--cursor-glow-opacity", "1");
    };
    const moverBrilho = (evento) => {
      if (evento.pointerType !== "mouse") return;
      ultimaPosicao = { x: evento.clientX, y: evento.clientY };
      if (!quadroPendente) quadroPendente = window.requestAnimationFrame(atualizarBrilho);
    };
    const ocultarBrilho = (evento) => {
      if (evento.relatedTarget) return;
      ultimaPosicao = null;
      document.documentElement.style.setProperty("--cursor-glow-opacity", "0");
    };

    window.addEventListener("pointermove", moverBrilho, { passive: true });
    document.documentElement.addEventListener("pointerleave", ocultarBrilho);
    return () => {
      window.removeEventListener("pointermove", moverBrilho);
      document.documentElement.removeEventListener("pointerleave", ocultarBrilho);
      if (quadroPendente) window.cancelAnimationFrame(quadroPendente);
      document.documentElement.style.removeProperty("--cursor-glow-x");
      document.documentElement.style.removeProperty("--cursor-glow-y");
      document.documentElement.style.removeProperty("--cursor-glow-opacity");
    };
  }, []);

  useEffect(() => {
    const controlador = new AbortController();
    setCarregando(true);
    setErroCarregamento(false);
    listarAtividades(controlador.signal)
      .then((dados) => setAtividades(dados))
      .catch((erro) => { if (erro.name !== "AbortError") setErroCarregamento(true); })
      .finally(() => { if (!controlador.signal.aborted) setCarregando(false); });
    return () => controlador.abort();
  }, [tentativa]);

  useEffect(() => {
    const controlador = new AbortController();
    consultarSessao(controlador.signal)
      .then((sessao) => {
        const sessaoAtiva = Boolean(sessao.autenticado);
        setAutenticado(sessaoAtiva);
        setPainelAtivo(sessaoAtiva);
      })
      .catch(() => {
        setAutenticado(false);
        setPainelAtivo(false);
      })
      .finally(() => { if (!controlador.signal.aborted) setVerificandoSessao(false); });
    return () => controlador.abort();
  }, []);

  function salvarAtividade(atividade, atualizando = false) {
    setAtividades((atuais) => atualizando
      ? atuais.map((atual) => atual.id === atividade.id ? atividade : atual)
      : [atividade, ...atuais]);
  }

  async function entrar(credenciais) {
    await iniciarSessao(credenciais);
    setAutenticado(true);
    setPainelAtivo(true);
    setLoginAberto(false);
  }

  async function removerAtividade(id) {
    await excluirAtividade(id);
    setAtividades((atuais) => atuais.filter((atividade) => atividade.id !== id));
  }

  async function sair() {
    try {
      await encerrarSessao();
    } finally {
      setAutenticado(false);
      setPainelAtivo(false);
    }
  }

  return (
    <>
      <a className="pular-conteudo" href="#conteudo">Pular para o conteúdo</a>
      <BarraNavegacao
        autenticado={autenticado}
        painelAtivo={painelAtivo}
        tema={tema}
        aoAlterarTema={() => setTema((atual) => atual === "dark" ? "light" : "dark")}
        aoEntrar={() => setLoginAberto(true)}
        aoAlternarPainel={() => setPainelAtivo((atual) => !atual)}
        aoSair={sair}
      />
      {autenticado && painelAtivo ? (
        <main id="conteudo">
          <PainelAdministracao atividades={atividades} aoSalvar={salvarAtividade} aoExcluir={removerAtividade} />
        </main>
      ) : (
        <>
          <Apresentacao />
          <FaixaCarrossel />
          <main id="conteudo">
            <SecaoAtividades
              atividades={atividades}
              carregando={carregando}
              erro={erroCarregamento}
              aoTentarNovamente={() => setTentativa((atual) => atual + 1)}
              aoAbrir={(atividade, elemento, variante) => {
                focoAnteriorRef.current = document.activeElement;
                const retangulo = elemento?.getBoundingClientRect();
                setOrigemAtividade(retangulo ? {
                  left: retangulo.left,
                  top: retangulo.top,
                  width: retangulo.width,
                  height: retangulo.height,
                } : null);
                setVarianteAtividade(variante || "padrao");
                setAtividadeSelecionada(atividade);
              }}
            />
          </main>
        </>
      )}
      <Rodape />
      <DetalheAtividade key={atividadeSelecionada?.id ?? "nenhuma"} atividade={atividadeSelecionada} origem={origemAtividade} variante={varianteAtividade} aoFechar={setAtividadeSelecionada} focoAnteriorRef={focoAnteriorRef} />
      <ModalLogin aberto={loginAberto && !verificandoSessao} aoFechar={() => setLoginAberto(false)} aoEntrar={entrar} />
    </>
  );
}