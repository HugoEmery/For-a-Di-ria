/* =========================================================
   FORÇA DIÁRIA — script.js
   Gerencia: menu ativo, checklist de exercícios,
   registro de dias de acesso e calendário do planner.
   Dados salvos em localStorage.
   ========================================================= */

const STORAGE_VISITS = "fd_dias_visitados";   // array de datas "AAAA-MM-DD"
const STORAGE_CHECKS = "fd_exercicios_check"; // objeto { "exercicioId": ["AAAA-MM-DD", ...] }

/* ---------- Utilidades de data ---------- */
function hojeISO(){
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,"0");
  const day = String(d.getDate()).padStart(2,"0");
  return `${y}-${m}-${day}`;
}

function lerJSON(chave, padrao){
  try{
    const valor = localStorage.getItem(chave);
    return valor ? JSON.parse(valor) : padrao;
  }catch(e){
    return padrao;
  }
}

function salvarJSON(chave, dado){
  localStorage.setItem(chave, JSON.stringify(dado));
}

/* ---------- Registro de acesso diário ---------- */
function registrarAcessoHoje(){
  const visitas = lerJSON(STORAGE_VISITS, []);
  const hoje = hojeISO();
  if(!visitas.includes(hoje)){
    visitas.push(hoje);
    salvarJSON(STORAGE_VISITS, visitas);
  }
  return visitas;
}

/* ---------- Marcar item ativo do menu ---------- */
function marcarMenuAtivo(){
  const links = document.querySelectorAll(".main-nav a");
  const atual = window.location.pathname.split("/").pop() || "index.html";
  links.forEach(link => {
    const destino = link.getAttribute("href").split("/").pop();
    if(destino === atual){
      link.classList.add("active");
    }
  });
}

/* ---------- Checklist de exercícios ---------- */
function inicializarChecklist(){
  const botao = document.querySelector(".btn-check");
  if(!botao) return;

  const exercicioId = botao.dataset.exercicio;
  if(!exercicioId) return;

  const checks = lerJSON(STORAGE_CHECKS, {});
  const dias = checks[exercicioId] || [];
  const hoje = hojeISO();

  function atualizarVisual(){
    const diasAtualizados = checks[exercicioId] || [];
    const feitoHoje = diasAtualizados.includes(hoje);
    botao.textContent = feitoHoje ? "✓ Concluído hoje" : "Marcar como concluído";
    botao.classList.toggle("done", feitoHoje);

    const contador = document.querySelector(".checklist-box .streak");
    if(contador){
      contador.textContent = `Total de dias concluídos: ${diasAtualizados.length}`;
    }
  }

  atualizarVisual();

  botao.addEventListener("click", () => {
    const lista = checks[exercicioId] || [];
    const indice = lista.indexOf(hoje);
    if(indice === -1){
      lista.push(hoje);
    } else {
      lista.splice(indice, 1);
    }
    checks[exercicioId] = lista;
    salvarJSON(STORAGE_CHECKS, checks);
    atualizarVisual();
  });
}

/* ---------- Calendário do Planner ---------- */
const DIAS_SEMANA = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];
const MESES = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];

let calendarioEstado = { ano: 0, mes: 0 };

function inicializarPlanner(){
  const container = document.querySelector(".calendar");
  if(!container) return;

  const visitas = registrarAcessoHoje();

  const contadorEl = document.querySelector("[data-stat='dias-treino']");
  if(contadorEl){
    contadorEl.textContent = visitas.length;
  }

  const totalExercicios = document.querySelector("[data-stat='exercicios-feitos']");
  if(totalExercicios){
    const checks = lerJSON(STORAGE_CHECKS, {});
    let total = 0;
    Object.values(checks).forEach(lista => total += lista.length);
    totalExercicios.textContent = total;
  }

  const hoje = new Date();
  calendarioEstado.ano = hoje.getFullYear();
  calendarioEstado.mes = hoje.getMonth();

  renderizarCalendario(visitas);

  const btnAnterior = document.querySelector("[data-cal='anterior']");
  const btnProximo = document.querySelector("[data-cal='proximo']");

  if(btnAnterior){
    btnAnterior.addEventListener("click", () => {
      calendarioEstado.mes--;
      if(calendarioEstado.mes < 0){ calendarioEstado.mes = 11; calendarioEstado.ano--; }
      renderizarCalendario(visitas);
    });
  }
  if(btnProximo){
    btnProximo.addEventListener("click", () => {
      calendarioEstado.mes++;
      if(calendarioEstado.mes > 11){ calendarioEstado.mes = 0; calendarioEstado.ano++; }
      renderizarCalendario(visitas);
    });
  }

  marcarLinhaDeHoje();
}

function renderizarCalendario(visitas){
  const titulo = document.querySelector(".calendar-header .titulo-mes");
  const grade = document.querySelector(".calendar-grid");
  if(!grade) return;

  const { ano, mes } = calendarioEstado;
  titulo.textContent = `${MESES[mes]} ${ano}`;

  grade.innerHTML = "";

  DIAS_SEMANA.forEach(d => {
    const el = document.createElement("div");
    el.className = "dow";
    el.textContent = d;
    grade.appendChild(el);
  });

  const primeiroDia = new Date(ano, mes, 1).getDay();
  const totalDias = new Date(ano, mes + 1, 0).getDate();
  const hoje = hojeISO();

  for(let i = 0; i < primeiroDia; i++){
    const vazio = document.createElement("div");
    vazio.className = "day empty";
    grade.appendChild(vazio);
  }

  for(let dia = 1; dia <= totalDias; dia++){
    const m = String(mes + 1).padStart(2,"0");
    const d = String(dia).padStart(2,"0");
    const iso = `${ano}-${m}-${d}`;

    const el = document.createElement("div");
    el.className = "day active";
    el.textContent = dia;

    if(visitas.includes(iso)) el.classList.add("visited");
    if(iso === hoje) el.classList.add("today");

    grade.appendChild(el);
  }
}

/* Destaca a linha correspondente ao dia de hoje na tabela semanal */
function marcarLinhaDeHoje(){
  const tabela = document.querySelector(".weekly-table");
  if(!tabela) return;

  const indiceHoje = new Date().getDay(); // 0=domingo .. 6=sábado
  // mapeia para Seg=0 ... Dom=6, conforme ordem da tabela
  const indiceTabela = indiceHoje === 0 ? 6 : indiceHoje - 1;

  const linhas = tabela.querySelectorAll("tbody tr");
  linhas.forEach((linha, i) => {
    if(i === indiceTabela){
      linha.classList.add("today-row");
    }
  });
}

/* ---------- Inicialização geral ---------- */
document.addEventListener("DOMContentLoaded", () => {
  registrarAcessoHoje();
  marcarMenuAtivo();
  inicializarChecklist();
  inicializarPlanner();
});
