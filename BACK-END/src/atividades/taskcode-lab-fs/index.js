const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const DATA_DIRECTORY = path.join(__dirname, "data");
const PRIORIDADES = new Set(["alta", "média", "baixa"]);
const CONFIGURACOES = {
  tasks: { arquivo: "tasks.json", propriedade: "tasks" },
  products: { arquivo: "products.json", propriedade: "products" },
};

function obterConfiguracao(tipo) {
  const configuracao = CONFIGURACOES[tipo];
  if (!configuracao) throw new RangeError("Tipo inválido. Use 'tasks' ou 'products'.");
  return configuracao;
}

function validarId(id) {
  const valor = Number(id);
  if (!Number.isSafeInteger(valor) || valor <= 0) {
    throw new TypeError("O ID deve ser um inteiro positivo.");
  }
  return valor;
}

function validarTexto(valor, campo, { opcional = false, permitirVazio = false } = {}) {
  if (opcional && valor === undefined) return undefined;
  if (typeof valor !== "string" || (!permitirVazio && !valor.trim())) {
    throw new TypeError(`O campo '${campo}' deve ser um texto não vazio.`);
  }
  return valor.trim();
}

function validarPrioridade(valor, { opcional = false } = {}) {
  if (opcional && valor === undefined) return undefined;
  if (!PRIORIDADES.has(valor)) {
    throw new TypeError("A prioridade deve ser 'alta', 'média' ou 'baixa'.");
  }
  return valor;
}

function validarTags(valor, { opcional = false } = {}) {
  if (opcional && valor === undefined) return undefined;
  if (!Array.isArray(valor) || valor.some((tag) => typeof tag !== "string" || !tag.trim())) {
    throw new TypeError("As tags devem ser uma lista de textos não vazios.");
  }
  return valor.map((tag) => tag.trim());
}

function validarPreco(valor) {
  if (typeof valor !== "number" || !Number.isFinite(valor) || valor < 0) {
    throw new TypeError("O preço deve ser um número não negativo.");
  }
  return valor;
}

function validarBooleano(valor, campo) {
  if (typeof valor !== "boolean") {
    throw new TypeError(`O campo '${campo}' deve ser true ou false.`);
  }
  return valor;
}

function validarAtualizacao(dados, camposPermitidos, validadores) {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
    throw new TypeError("As alterações devem ser enviadas como um objeto.");
  }

  const chaves = Object.keys(dados);
  if (chaves.length === 0) throw new TypeError("Informe pelo menos um campo para atualizar.");
  for (const chave of chaves) {
    if (!camposPermitidos.includes(chave)) {
      throw new TypeError(`O campo '${chave}' não pode ser atualizado.`);
    }
  }

  return Object.fromEntries(chaves.map((chave) => [chave, validadores[chave](dados[chave])]));
}

function validarTarefa(dados) {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
    throw new TypeError("A tarefa deve ser um objeto.");
  }
  const title = validarTexto(dados.title, "title");
  const description = dados.description === undefined
    ? ""
    : validarTexto(dados.description, "description", { permitirVazio: true });
  const priority = dados.priority === undefined ? "média" : validarPrioridade(dados.priority);
  const tags = dados.tags === undefined ? [] : validarTags(dados.tags);
  return { title, description, priority, tags };
}

function validarProduto(dados) {
  if (!dados || typeof dados !== "object" || Array.isArray(dados)) {
    throw new TypeError("O produto deve ser um objeto.");
  }
  const name = validarTexto(dados.name, "name");
  const description = dados.description === undefined ? "" : validarTexto(dados.description, "description");
  const price = validarPreco(dados.price);
  const available = dados.available === undefined ? true : validarBooleano(dados.available, "available");
  return { name, description, price, available };
}

async function lerColecao(tipo, diretorio = DATA_DIRECTORY) {
  const configuracao = obterConfiguracao(tipo);
  const caminho = path.join(diretorio, configuracao.arquivo);
  let conteudo;
  try {
    conteudo = await fs.readFile(caminho, "utf8");
  } catch (erro) {
    if (erro.code === "ENOENT") {
      throw new Error(`O arquivo ${caminho} não existe. Reponha o arquivo JSON de dados antes de continuar.`);
    }
    throw erro;
  }

  let banco;
  try {
    banco = JSON.parse(conteudo);
  } catch (erro) {
    throw new Error(`O arquivo ${caminho} contém JSON inválido: ${erro.message}`);
  }
  const registros = banco?.[configuracao.propriedade];
  if (!Array.isArray(registros)) {
    throw new TypeError(`O arquivo ${caminho} deve conter uma lista '${configuracao.propriedade}'.`);
  }
  return { caminho, propriedade: configuracao.propriedade, registros };
}

async function gravarColecao(colecao) {
  const temporario = path.join(path.dirname(colecao.caminho), `.${path.basename(colecao.caminho)}.${randomUUID()}.tmp`);
  const conteudo = `${JSON.stringify({ [colecao.propriedade]: colecao.registros }, null, 2)}\n`;
  try {
    await fs.writeFile(temporario, conteudo, { encoding: "utf8", flag: "wx" });
    await fs.rename(temporario, colecao.caminho);
  } catch (erro) {
    await fs.rm(temporario, { force: true });
    throw erro;
  }
}

function obterRegistro(registros, id, entidade) {
  const registro = registros.find((item) => item.id === id);
  if (!registro) throw new Error(`${entidade} com ID ${id} não encontrado.`);
  return registro;
}

function gerarProximoId(registros) {
  const ids = new Set(registros.map((registro) => registro.id));
  let id = registros.reduce((maior, registro) => Math.max(maior, registro.id), 0) + 1;
  while (ids.has(id)) id += 1;
  if (!Number.isSafeInteger(id)) throw new RangeError("Não foi possível gerar outro ID seguro.");
  return id;
}

async function listarTarefas(diretorio) {
  return (await lerColecao("tasks", diretorio)).registros;
}

async function listarTarefasConcluidas(diretorio) {
  return (await listarTarefas(diretorio)).filter((tarefa) => tarefa.completed);
}

async function listarTarefasPorPrioridade(prioridade, diretorio) {
  return (await listarTarefas(diretorio)).filter(
    (tarefa) => tarefa.priority === validarPrioridade(prioridade),
  );
}

async function adicionarTarefa(dados, diretorio) {
  const tarefaValidada = validarTarefa(dados);
  const colecao = await lerColecao("tasks", diretorio);
  const tarefa = {
    id: gerarProximoId(colecao.registros),
    ...tarefaValidada,
    completed: false,
    createdAt: new Date().toISOString(),
    updatedAt: null,
  };
  colecao.registros.push(tarefa);
  await gravarColecao(colecao);
  return tarefa;
}

async function marcarTarefaConcluida(id, diretorio) {
  return atualizarTarefa(id, { completed: true }, diretorio);
}

async function atualizarTituloTarefa(id, title, diretorio) {
  return atualizarTarefa(id, { title }, diretorio);
}

async function atualizarTarefa(id, alteracoes, diretorio) {
  const idValidado = validarId(id);
  const atualizacao = validarAtualizacao(
    alteracoes,
    ["title", "description", "completed", "priority", "tags"],
    {
      title: (valor) => validarTexto(valor, "title"),
      description: (valor) => validarTexto(valor, "description", { permitirVazio: true }),
      completed: (valor) => validarBooleano(valor, "completed"),
      priority: (valor) => validarPrioridade(valor),
      tags: (valor) => validarTags(valor),
    },
  );
  const colecao = await lerColecao("tasks", diretorio);
  const tarefa = obterRegistro(colecao.registros, idValidado, "Tarefa");
  Object.assign(tarefa, atualizacao, { updatedAt: new Date().toISOString() });
  await gravarColecao(colecao);
  return tarefa;
}

async function alternarStatusTarefa(id, diretorio) {
  const idValidado = validarId(id);
  const colecao = await lerColecao("tasks", diretorio);
  const tarefa = obterRegistro(colecao.registros, idValidado, "Tarefa");
  tarefa.completed = !tarefa.completed;
  tarefa.updatedAt = new Date().toISOString();
  await gravarColecao(colecao);
  return tarefa;
}

async function removerTarefa(id, diretorio) {
  return removerRegistro("tasks", id, "Tarefa", diretorio);
}

async function listarProdutos(diretorio) {
  return (await lerColecao("products", diretorio)).registros;
}

async function listarProdutosDisponiveis(diretorio) {
  return (await listarProdutos(diretorio)).filter((produto) => produto.available);
}

async function buscarProduto(id, diretorio) {
  const idValidado = validarId(id);
  return obterRegistro(await listarProdutos(diretorio), idValidado, "Produto");
}

async function adicionarProduto(dados, diretorio) {
  const produtoValidado = validarProduto(dados);
  const colecao = await lerColecao("products", diretorio);
  const produto = {
    id: gerarProximoId(colecao.registros),
    ...produtoValidado,
    createdAt: new Date().toISOString(),
    updatedAt: null,
  };
  colecao.registros.push(produto);
  await gravarColecao(colecao);
  return produto;
}

async function atualizarProduto(id, alteracoes, diretorio) {
  const idValidado = validarId(id);
  const atualizacao = validarAtualizacao(
    alteracoes,
    ["name", "description", "price", "available"],
    {
      name: (valor) => validarTexto(valor, "name"),
      description: (valor) => validarTexto(valor, "description"),
      price: validarPreco,
      available: (valor) => validarBooleano(valor, "available"),
    },
  );
  const colecao = await lerColecao("products", diretorio);
  const produto = obterRegistro(colecao.registros, idValidado, "Produto");
  Object.assign(produto, atualizacao, { updatedAt: new Date().toISOString() });
  await gravarColecao(colecao);
  return produto;
}

async function removerProduto(id, diretorio) {
  return removerRegistro("products", id, "Produto", diretorio);
}

async function removerRegistro(tipo, id, entidade, diretorio) {
  const idValidado = validarId(id);
  const colecao = await lerColecao(tipo, diretorio);
  const indice = colecao.registros.findIndex((registro) => registro.id === idValidado);
  if (indice < 0) throw new Error(`${entidade} com ID ${idValidado} não encontrado.`);
  const [removido] = colecao.registros.splice(indice, 1);
  await gravarColecao(colecao);
  return removido;
}

function lerJsonArgumento(valor) {
  try {
    return JSON.parse(valor);
  } catch (erro) {
    throw new TypeError(`As alterações precisam ser um JSON válido: ${erro.message}`);
  }
}

function obterUso() {
  return [
    "Uso:",
    "  node index.js tasks list|completed|priority <alta|média|baixa>",
    '  node index.js tasks add "<título>" [descrição] [prioridade]',
    "  node index.js tasks complete|toggle|delete <id>",
    '  node index.js tasks rename <id> "<novo título>"',
    '  node index.js tasks update <id> \'{"description":"...","priority":"alta"}\'',
    "  node index.js products list|available|get <id>",
    '  node index.js products add "<nome>" <preço> [descrição]',
    '  node index.js products update <id> \'{"price":7.5,"available":false}\'',
    "  node index.js products delete <id>",
  ].join("\n");
}

async function executarComando(argumentos) {
  const [tipo, comando, ...parametros] = argumentos;
  if (!tipo || !comando) throw new Error(obterUso());
  if (!CONFIGURACOES[tipo]) throw new RangeError(`Tipo inválido '${tipo}'. Use 'tasks' ou 'products'.`);

  if (tipo === "tasks") {
    if (comando === "list" && parametros.length === 0) return listarTarefas();
    if (comando === "completed" && parametros.length === 0) return listarTarefasConcluidas();
    if (comando === "priority" && parametros.length === 1) return listarTarefasPorPrioridade(parametros[0]);
    if (comando === "add" && parametros.length >= 1 && parametros.length <= 3) {
      return adicionarTarefa({
        title: parametros[0],
        description: parametros[1] || "",
        priority: parametros[2] || "média",
      });
    }
    if (comando === "complete" && parametros.length === 1) return marcarTarefaConcluida(parametros[0]);
    if (comando === "toggle" && parametros.length === 1) return alternarStatusTarefa(parametros[0]);
    if (comando === "delete" && parametros.length === 1) return removerTarefa(parametros[0]);
    if (comando === "rename" && parametros.length === 2) {
      return atualizarTituloTarefa(parametros[0], parametros[1]);
    }
    if (comando === "update" && parametros.length === 2) {
      return atualizarTarefa(parametros[0], lerJsonArgumento(parametros[1]));
    }
  }

  if (tipo === "products") {
    if (comando === "list" && parametros.length === 0) return listarProdutos();
    if (comando === "available" && parametros.length === 0) return listarProdutosDisponiveis();
    if (comando === "get" && parametros.length === 1) return buscarProduto(parametros[0]);
    if (comando === "add" && parametros.length >= 2 && parametros.length <= 3) {
      return adicionarProduto({
        name: parametros[0],
        price: Number(parametros[1]),
        description: parametros[2] || "",
      });
    }
    if (comando === "update" && parametros.length === 2) {
      return atualizarProduto(parametros[0], lerJsonArgumento(parametros[1]));
    }
    if (comando === "delete" && parametros.length === 1) return removerProduto(parametros[0]);
  }

  throw new Error(`Comando inválido.\n\n${obterUso()}`);
}

module.exports = {
  adicionarProduto,
  adicionarTarefa,
  alternarStatusTarefa,
  atualizarProduto,
  atualizarTarefa,
  atualizarTituloTarefa,
  buscarProduto,
  executarComando,
  listarProdutos,
  listarProdutosDisponiveis,
  listarTarefas,
  listarTarefasConcluidas,
  listarTarefasPorPrioridade,
  marcarTarefaConcluida,
  obterUso,
  removerProduto,
  removerTarefa,
};

if (require.main === module) {
  executarComando(process.argv.slice(2))
    .then((resultado) => {
      if (resultado !== undefined) console.log(JSON.stringify(resultado, null, 2));
    })
    .catch((erro) => {
      console.error(erro.message);
      process.exitCode = 1;
    });
}
