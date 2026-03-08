const gradeNotas = document.getElementById("gradeNotas");
const btnNovaNota = document.getElementById("btnNovaNota");
const btnLimpar = document.getElementById("btnLimpar");
const buscarNota = document.getElementById("buscarNota");
const contadorNotas = document.getElementById("contadorNotas");

window.onload = () => {
  carregarNotas();
};

btnNovaNota.addEventListener("click", () => {
  criarCard("", obterDataHora());
  salvarNotas();
});

btnLimpar.addEventListener("click", () => {

  if(confirm("Apagar todas as notas?")){

    localStorage.removeItem("notas");
    gradeNotas.innerHTML="";
    atualizarContador();

  }

});

function obterDataHora(){

  const agora = new Date();

  return agora.toLocaleString("pt-BR", {
    day:"2-digit",
    month:"2-digit",
    year:"numeric",
    hour:"2-digit",
    minute:"2-digit"
  });

}

function criarCard(texto, data){

  const card = document.createElement("div");
  card.classList.add("card");

  card.innerHTML = `
  
  <textarea placeholder="Digite sua nota...">${texto}</textarea>
  <span class="data"> ${data}</span>
  <button class="btnExcluir">✖</button>
  
  `;

  const textarea = card.querySelector("textarea");
  const dataSpan = card.querySelector(".data");
  const btnExcluir = card.querySelector(".btnExcluir");

  textarea.addEventListener("input", ()=>{

    dataSpan.innerText = "🕒 " + obterDataHora();
    salvarNotas();

  });

  btnExcluir.addEventListener("click", ()=>{

    card.remove();
    salvarNotas();
    atualizarContador();

  });

  gradeNotas.appendChild(card);

  atualizarContador();

}

function salvarNotas(){

  const notas=[];

  document.querySelectorAll(".card").forEach(card=>{

    notas.push({

      texto:card.querySelector("textarea").value,
      data:card.querySelector(".data").innerText

    });

  });

  localStorage.setItem("notas",JSON.stringify(notas));

}

function carregarNotas(){

  gradeNotas.innerHTML="";

  const notas = JSON.parse(localStorage.getItem("notas")) || [];

  notas.forEach(nota=>{

    criarCard(nota.texto, nota.data);

  });

  atualizarContador();

}

function atualizarContador(){

  const total = document.querySelectorAll(".card").length;

  contadorNotas.innerText = `Total de notas: ${total}`;

}

buscarNota.addEventListener("input", ()=>{

  const textoBusca = buscarNota.value.toLowerCase();

  document.querySelectorAll(".card").forEach(card=>{

    const conteudo = card.querySelector("textarea").value.toLowerCase();

    if(conteudo.includes(textoBusca)){
      card.style.display = "block";
    } else {
      card.style.display = "none";
    }

  });

});