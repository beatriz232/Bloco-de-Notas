const gradeFixadas = document.getElementById("gradeFixadas");
const gradeOutras = document.getElementById("gradeOutras");
const secaoFixadas = document.getElementById("secaoFixadas");
const secaoOutras = document.getElementById("secaoOutras");
const tituloOutras = document.getElementById("tituloOutras");
const modeloNota = document.getElementById("modeloNota");
const estadoVazio = document.getElementById("estadoVazio");
const tituloVazio = document.getElementById("tituloVazio");
const descricaoVazio = document.getElementById("descricaoVazio");
const btnNovaNota = document.getElementById("btnNovaNota");
const btnPrimeiraNota = document.getElementById("btnPrimeiraNota");
const btnLimpar = document.getElementById("btnLimpar");
const buscarNota = document.getElementById("buscarNota");
const contadorNotas = document.getElementById("contadorNotas");
const statusSalvamento = document.getElementById("statusSalvamento");
const notificacao = document.getElementById("notificacao");

let notas = [];
let proximoId = 1;
let erroDeCarregamento = false;
let temporizadorSalvamento;
let temporizadorNotificacao;

function carregarNotas() {
  try {
    const armazenadas = localStorage.getItem("notas");
    const dados = armazenadas === null ? [] : JSON.parse(armazenadas);

    if (!Array.isArray(dados)) {
      throw new TypeError("O conteúdo salvo não é uma lista de notas.");
    }

    notas = dados.map((nota) => {
      if (!nota || typeof nota !== "object" || typeof nota.texto !== "string" || typeof nota.data !== "string" ||
          ("titulo" in nota && typeof nota.titulo !== "string")) {
        throw new TypeError("Uma das notas salvas tem um formato inválido.");
      }

      return {
        id: String(proximoId++),
        titulo: nota.titulo || "",
        texto: nota.texto,
        data: nota.data,
        fixada: Boolean(nota.fixada)
      };
    });
  } catch (erro) {
    erroDeCarregamento = true;
    console.error("Não foi possível carregar as notas salvas.", erro);
    statusSalvamento.textContent = "Falha ao carregar notas";
    statusSalvamento.classList.add("erro");
    tituloVazio.textContent = "Não foi possível carregar as notas";
    descricaoVazio.textContent = "Os dados salvos parecem inválidos. Eles foram preservados para evitar perda de conteúdo.";
    btnNovaNota.disabled = true;
    btnPrimeiraNota.disabled = true;
  }

  renderizarNotas();
}

function obterDataHora() {
  return new Date().toISOString();
}

function formatarData(data) {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(data)) {
    return data.replace(/^\s*🕒\s*/, "");
  }

  const dataNota = new Date(data);
  if (Number.isNaN(dataNota.getTime())) {
    return data.replace(/^\s*🕒\s*/, "");
  }

  const agora = new Date();
  const inicioHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const inicioNota = new Date(dataNota.getFullYear(), dataNota.getMonth(), dataNota.getDate());
  const diferencaDias = Math.round((inicioHoje - inicioNota) / 86400000);
  const horario = new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit"
  }).format(dataNota);

  if (diferencaDias === 0) {
    return `Hoje, ${horario}`;
  }
  if (diferencaDias === 1) {
    return `Ontem, ${horario}`;
  }

  return new Intl.DateTimeFormat("pt-BR", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(dataNota);
}

function criarCard(nota) {
  const card = modeloNota.content.firstElementChild.cloneNode(true);
  const titulo = card.querySelector(".nota-titulo");
  const textarea = card.querySelector("textarea");
  const data = card.querySelector(".data");
  const caracteres = card.querySelector(".caracteres");
  const btnFixar = card.querySelector(".btnFixar");
  const btnExcluir = card.querySelector(".btnExcluir");

  card.dataset.id = nota.id;
  titulo.value = nota.titulo;
  textarea.value = nota.texto;
  data.dateTime = /^\d{4}-\d{2}-\d{2}T/.test(nota.data) ? nota.data : "";
  data.textContent = formatarData(nota.data);
  atualizarContagemCaracteres(textarea, caracteres);
  ajustarAltura(textarea);
  atualizarEstadoFixacao(card, btnFixar, nota.fixada);

  titulo.addEventListener("input", () => {
    nota.titulo = titulo.value;
    atualizarDataNota(nota, data);
    salvarNotas();
    atualizarVisibilidade();
  });

  textarea.addEventListener("input", () => {
    nota.texto = textarea.value;
    atualizarDataNota(nota, data);
    atualizarContagemCaracteres(textarea, caracteres);
    ajustarAltura(textarea);
    salvarNotas();
    atualizarVisibilidade();
  });

  btnFixar.addEventListener("click", () => alternarFixacao(nota.id));
  btnExcluir.addEventListener("click", () => excluirNota(nota.id));

  return card;
}

function atualizarDataNota(nota, elementoData) {
  nota.data = obterDataHora();
  elementoData.dateTime = nota.data;
  elementoData.textContent = formatarData(nota.data);
}

function atualizarEstadoFixacao(card, botao, fixada) {
  card.classList.toggle("fixada", fixada);
  botao.setAttribute("aria-label", fixada ? "Desafixar nota" : "Fixar nota");
  botao.title = fixada ? "Desafixar nota" : "Fixar nota";
}

function atualizarContagemCaracteres(textarea, contador) {
  const total = textarea.value.length;
  contador.textContent = `${total} ${total === 1 ? "caractere" : "caracteres"}`;
}

function ajustarAltura(textarea) {
  textarea.style.height = "auto";
  textarea.style.height = `${textarea.scrollHeight}px`;
}

function renderizarNotas() {
  gradeFixadas.replaceChildren();
  gradeOutras.replaceChildren();

  notas.forEach((nota) => {
    const card = criarCard(nota);
    (nota.fixada ? gradeFixadas : gradeOutras).appendChild(card);
  });

  btnLimpar.disabled = notas.length === 0 || erroDeCarregamento;
  btnNovaNota.disabled = erroDeCarregamento;
  btnPrimeiraNota.disabled = erroDeCarregamento;
  atualizarVisibilidade();
}

function atualizarVisibilidade() {
  const consulta = buscarNota.value.trim().toLocaleLowerCase("pt-BR");
  const cards = [...document.querySelectorAll(".card")];
  let encontrados = 0;

  cards.forEach((card) => {
    const titulo = card.querySelector(".nota-titulo").value;
    const texto = `${titulo}\n${card.querySelector("textarea").value}`.toLocaleLowerCase("pt-BR");
    card.hidden = !texto.includes(consulta);
    if (!card.hidden) {
      encontrados++;
    }
  });

  const fixadasVisiveis = [...gradeFixadas.querySelectorAll(".card:not([hidden])")].length;
  const outrasVisiveis = [...gradeOutras.querySelectorAll(".card:not([hidden])")].length;
  secaoFixadas.hidden = fixadasVisiveis === 0;
  secaoOutras.hidden = outrasVisiveis === 0;
  tituloOutras.hidden = fixadasVisiveis === 0 || outrasVisiveis === 0;

  const buscando = consulta.length > 0;
  estadoVazio.hidden = notas.length > 0 && encontrados > 0;

  if (buscando && encontrados === 0) {
    tituloVazio.textContent = "Nada encontrado";
    descricaoVazio.textContent = `Nenhuma nota contém "${buscarNota.value.trim()}".`;
    btnPrimeiraNota.hidden = true;
    estadoVazio.hidden = false;
  } else if (notas.length === 0 && !erroDeCarregamento) {
    tituloVazio.textContent = "Nenhuma nota ainda";
    descricaoVazio.textContent = "Suas anotações ficam salvas automaticamente neste navegador.";
    btnPrimeiraNota.hidden = false;
    estadoVazio.hidden = false;
  } else if (notas.length > 0) {
    btnPrimeiraNota.hidden = true;
  }

  if (buscando) {
    contadorNotas.textContent = `${encontrados} de ${notas.length} notas para "${buscarNota.value.trim()}"`;
  } else {
    contadorNotas.textContent = `${notas.length} ${notas.length === 1 ? "nota" : "notas"}`;
  }
}

function salvarNotas() {
  if (erroDeCarregamento) {
    return;
  }

  clearTimeout(temporizadorSalvamento);

  try {
    const dados = notas.map(({ titulo, texto, data, fixada }) => ({ titulo, texto, data, fixada }));
    localStorage.setItem("notas", JSON.stringify(dados));
    statusSalvamento.textContent = "✓ Salvo";
    statusSalvamento.classList.remove("erro");
    statusSalvamento.classList.add("salvo-recente");
    temporizadorSalvamento = setTimeout(() => {
      statusSalvamento.textContent = "✓ Salvo neste navegador";
      statusSalvamento.classList.remove("salvo-recente");
    }, 1200);
  } catch (erro) {
    console.error("Não foi possível salvar as notas.", erro);
    statusSalvamento.textContent = "Falha ao salvar";
    statusSalvamento.classList.remove("salvo-recente");
    statusSalvamento.classList.add("erro");
  }
}

function criarNovaNota() {
  if (erroDeCarregamento) {
    return;
  }

  buscarNota.value = "";
  const nota = {
    id: String(proximoId++),
    titulo: "",
    texto: "",
    data: obterDataHora(),
    fixada: false
  };
  notas.unshift(nota);
  salvarNotas();
  renderizarNotas();
  gradeOutras.querySelector(".card .nota-titulo").focus();
}

function alternarFixacao(id) {
  const indice = notas.findIndex((nota) => nota.id === id);
  if (indice === -1) {
    return;
  }

  const [nota] = notas.splice(indice, 1);
  nota.fixada = !nota.fixada;
  const primeiroIndiceDoGrupo = notas.findIndex((outra) => outra.fixada === nota.fixada);

  if (primeiroIndiceDoGrupo === -1) {
    if (nota.fixada) {
      notas.unshift(nota);
    } else {
      notas.push(nota);
    }
  } else {
    notas.splice(primeiroIndiceDoGrupo, 0, nota);
  }

  salvarNotas();
  renderizarNotas();
}

function excluirNota(id) {
  if (erroDeCarregamento) {
    return;
  }

  const indice = notas.findIndex((nota) => nota.id === id);
  if (indice === -1) {
    return;
  }

  const [nota] = notas.splice(indice, 1);
  salvarNotas();
  renderizarNotas();

  const primeiraLinha = nota.texto.split(/\r?\n/)[0].trim();
  const trecho = primeiraLinha.length > 42 ? `${primeiraLinha.slice(0, 42)}…` : primeiraLinha;
  mostrarNotificacao(`“${trecho || "Nota vazia"}” excluída.`, "Desfazer", () => {
    notas.splice(Math.min(indice, notas.length), 0, nota);
    salvarNotas();
    renderizarNotas();
  });
}

function limparNotas() {
  if (erroDeCarregamento || notas.length === 0 || !confirm("Apagar todas as notas?")) {
    return;
  }

  const notasRemovidas = [...notas];
  notas = [];
  salvarNotas();
  renderizarNotas();
  mostrarNotificacao("Todas as notas foram excluídas.", "Desfazer", () => {
    notas = notasRemovidas;
    salvarNotas();
    renderizarNotas();
  });
}

function mostrarNotificacao(mensagem, textoAcao, acao) {
  clearTimeout(temporizadorNotificacao);
  notificacao.replaceChildren(document.createTextNode(mensagem));

  if (acao) {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.textContent = textoAcao;
    botao.addEventListener("click", () => {
      dispensarNotificacao();
      acao();
    }, { once: true });
    notificacao.appendChild(botao);
  }

  notificacao.hidden = false;
  temporizadorNotificacao = setTimeout(dispensarNotificacao, 6000);
}

function dispensarNotificacao() {
  clearTimeout(temporizadorNotificacao);
  notificacao.hidden = true;
  notificacao.replaceChildren();
}

btnNovaNota.addEventListener("click", criarNovaNota);
btnPrimeiraNota.addEventListener("click", criarNovaNota);
btnLimpar.addEventListener("click", limparNotas);

buscarNota.addEventListener("input", atualizarVisibilidade);
buscarNota.addEventListener("keydown", (evento) => {
  if (evento.key === "Escape") {
    buscarNota.value = "";
    atualizarVisibilidade();
    buscarNota.blur();
  }
});

document.addEventListener("keydown", (evento) => {
  const elemento = evento.target;
  const digitando = elemento instanceof HTMLElement && (
    elemento.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(elemento.tagName)
  );

  if (evento.key === "/" && !digitando && !evento.ctrlKey && !evento.metaKey && !evento.altKey) {
    evento.preventDefault();
    buscarNota.focus();
  }
});

carregarNotas();
