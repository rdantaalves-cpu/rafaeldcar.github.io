const readline = require("node:readline/promises");
const { stdin, stdout } = require("node:process");

const CARGOS = new Map([
  [1, { nome: "Escriturário", percentual: 50 }],
  [2, { nome: "Secretário", percentual: 35 }],
  [3, { nome: "Caixa", percentual: 20 }],
  [4, { nome: "Gerente", percentual: 10 }],
  [5, { nome: "Diretor", percentual: 0 }],
]);

function converterNumero(valor, descricao) {
  const texto = String(valor).trim();
  if (!texto) throw new TypeError(`Informe ${descricao}.`);

  const numero = Number(texto.replace(",", "."));
  if (!Number.isFinite(numero)) throw new TypeError(`Informe ${descricao} com um valor numérico válido.`);
  return numero;
}

function converterHorarioBrasilParaFranca(horario) {
  const correspondencia = /^([01]?\d|2[0-3])[:.]([0-5]\d)$/.exec(String(horario).trim());
  if (!correspondencia) {
    throw new TypeError("Informe o horário no formato HH:MM, entre 00:00 e 23:59.");
  }

  const minutosDoDia = Number(correspondencia[1]) * 60 + Number(correspondencia[2]);
  const minutosNaFranca = (minutosDoDia + 5 * 60) % (24 * 60);
  const horas = String(Math.floor(minutosNaFranca / 60)).padStart(2, "0");
  const minutos = String(minutosNaFranca % 60).padStart(2, "0");
  return `${horas}:${minutos}`;
}

function calcularRaizQuadradaExata(valor) {
  const numero = converterNumero(valor, "um número inteiro");
  if (!Number.isSafeInteger(numero)) {
    throw new TypeError("Informe um número inteiro seguro.");
  }
  if (numero < 0) {
    return { exata: false, raiz: null };
  }

  const raiz = Math.floor(Math.sqrt(numero));
  return raiz * raiz === numero
    ? { exata: true, raiz }
    : { exata: false, raiz: null };
}

function calcularReajusteSalarial(codigoCargo, salarioAtual) {
  const codigo = converterNumero(codigoCargo, "o código do cargo");
  const salario = converterNumero(salarioAtual, "o salário");
  const cargo = CARGOS.get(codigo);

  if (!Number.isInteger(codigo) || !cargo) {
    throw new RangeError("O código do cargo deve ser um número inteiro de 1 a 5.");
  }
  if (
    salario < 0
    || !Number.isSafeInteger(Math.round(salario * 100))
    || Math.abs(salario - Math.round(salario * 100) / 100) > Number.EPSILON * Math.max(1, salario)
  ) {
    throw new TypeError("Informe um salário válido, não negativo e com até duas casas decimais.");
  }

  const salarioEmCentavos = Math.round(salario * 100);
  const aumentoEmCentavos = Math.round(salarioEmCentavos * cargo.percentual / 100);
  return {
    cargo: cargo.nome,
    percentual: cargo.percentual,
    aumento: aumentoEmCentavos / 100,
    novoSalario: (salarioEmCentavos + aumentoEmCentavos) / 100,
  };
}

function classificarAlturaEPeso(altura, peso) {
  const alturaEmMetros = converterNumero(altura, "a altura");
  const pesoEmKg = converterNumero(peso, "o peso");

  if (!Number.isFinite(alturaEmMetros) || alturaEmMetros <= 0) {
    throw new TypeError("A altura deve ser um número maior que zero.");
  }
  if (!Number.isFinite(pesoEmKg) || pesoEmKg < 0) {
    throw new TypeError("O peso deve ser um número não negativo.");
  }

  const faixaAltura = alturaEmMetros < 1.2 ? 0 : alturaEmMetros <= 1.7 ? 1 : 2;
  const faixaPeso = pesoEmKg <= 60 ? 0 : pesoEmKg <= 90 ? 1 : 2;
  const classificacoes = [
    ["A", "D", "G"],
    ["B", "E", "H"],
    ["C", "F", "I"],
  ];
  return classificacoes[faixaAltura][faixaPeso];
}

async function executarMenu() {
  const terminal = readline.createInterface({ input: stdin, output: stdout });
  const respostas = [];
  let aguardarResposta = null;
  let entradaEncerrada = false;
  terminal.on("line", (linha) => {
    if (aguardarResposta) {
      const resolver = aguardarResposta;
      aguardarResposta = null;
      resolver(linha);
    } else {
      respostas.push(linha);
    }
  });
  terminal.on("close", () => {
    entradaEncerrada = true;
    if (aguardarResposta) {
      const resolver = aguardarResposta;
      aguardarResposta = null;
      resolver(null);
    }
  });

  async function perguntar(mensagem) {
    stdout.write(mensagem);
    if (respostas.length > 0) return respostas.shift();
    if (entradaEncerrada) return null;
    return new Promise((resolver) => {
      aguardarResposta = resolver;
    });
  }

  try {
    while (true) {
      stdout.write(
        "\nAtividades de Codificação para Backend\n"
        + "1 - Converter horário Brasil/França\n"
        + "2 - Verificar raiz quadrada exata\n"
        + "3 - Calcular reajuste salarial\n"
        + "4 - Classificar altura e peso\n"
        + "0 - Sair\n",
      );
      const resposta = await perguntar("Escolha uma opção: ");
      if (resposta === null) return;
      const opcao = resposta.trim();

      if (opcao === "0") return;
      if (opcao === "1") {
        const horario = await perguntar("Horário no Brasil (HH:MM): ");
        stdout.write(`Horário na França: ${converterHorarioBrasilParaFranca(horario)}\n`);
      } else if (opcao === "2") {
        const valor = await perguntar("Número inteiro: ");
        const resultado = calcularRaizQuadradaExata(valor);
        stdout.write(resultado.exata
          ? `Raiz quadrada exata: ${resultado.raiz}\n`
          : `Não há raiz exata para ${valor.trim()}.\n`);
      } else if (opcao === "3") {
        stdout.write("Cargos: 1 Escriturário (50%), 2 Secretário (35%), 3 Caixa (20%), 4 Gerente (10%), 5 Diretor (sem aumento).\n");
        const codigo = await perguntar("Código do cargo: ");
        const salario = await perguntar("Salário atual: R$ ");
        const resultado = calcularReajusteSalarial(codigo, salario);
        stdout.write(
          `Cargo: ${resultado.cargo}\n`
          + `Aumento: ${resultado.percentual}% (R$ ${resultado.aumento.toFixed(2)})\n`
          + `Novo salário: R$ ${resultado.novoSalario.toFixed(2)}\n`,
        );
      } else if (opcao === "4") {
        const altura = await perguntar("Altura em metros: ");
        const peso = await perguntar("Peso em kg: ");
        stdout.write(`Classificação: ${classificarAlturaEPeso(altura, peso)}\n`);
      } else {
        stdout.write("Opção inválida. Escolha um número de 0 a 4.\n");
      }
    }
  } finally {
    terminal.close();
  }
}

module.exports = {
  calcularRaizQuadradaExata,
  calcularReajusteSalarial,
  classificarAlturaEPeso,
  converterHorarioBrasilParaFranca,
  executarMenu,
};

if (require.main === module) {
  executarMenu().catch((erro) => {
    console.error("Não foi possível executar as atividades:", erro.message);
    process.exitCode = 1;
  });
}
