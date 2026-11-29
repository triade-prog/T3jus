// Termos de uso e Política de privacidade: marca no índice a seção que está sendo lida (lateral no
// computador, barra no celular), fecha o índice do celular ao escolher, copia o link da seção, abre
// a impressão e mostra o aviso de quem chegou pelo convite (?de=convite). Sem script, o índice
// continua sendo uma lista de links e o do celular abre e fecha pelo próprio <details>.
const secoes = Array.from(document.querySelectorAll<HTMLElement>(".folha .sec[id]"));
const links = Array.from(document.querySelectorAll<HTMLAnchorElement>("[data-sec]"));
const agora = document.querySelector<HTMLElement>(".indice-cel .agora");
const det = document.querySelector<HTMLDetailsElement>(".indice-cel details");

function marcar(id: string) {
  for (const a of links) a.classList.toggle("atual", a.dataset.sec === id);
  const s = document.getElementById(id);
  if (agora && s) agora.textContent = s.dataset.rotulo ?? "";
}

let pedido = false;
function qual() {
  pedido = false;
  const y = window.innerHeight * 0.3;
  let id = secoes[0]?.id;
  for (const s of secoes) if (s.getBoundingClientRect().top < y) id = s.id;
  if (id) marcar(id);
}
window.addEventListener("scroll", () => {
  if (!pedido) {
    pedido = true;
    requestAnimationFrame(qual);
  }
}, { passive: true });
qual();

det?.addEventListener("click", (e) => {
  if ((e.target as Element).closest(".lista a[href^='#']")) det.open = false;
});

const aviso = document.querySelector<HTMLElement>(".copiado");
let tempo: number | undefined;
document.addEventListener("click", (e) => {
  const a = (e.target as Element).closest<HTMLAnchorElement>(".ancora");
  if (!a) return;
  const url = location.href.split("#")[0] + a.getAttribute("href");
  try {
    navigator.clipboard?.writeText(url).catch(() => {});
  } catch {
    // sem permissão para copiar: o link ainda leva à seção
  }
  if (aviso) {
    aviso.classList.add("mostra");
    window.clearTimeout(tempo);
    tempo = window.setTimeout(() => aviso.classList.remove("mostra"), 1800);
  }
});

for (const b of document.querySelectorAll<HTMLButtonElement>("[data-imprimir]")) {
  b.addEventListener("click", () => {
    if (det) det.open = false;
    window.print();
  });
}

if (new URLSearchParams(location.search).get("de") === "convite") {
  const c = document.querySelector<HTMLElement>(".aviso-doc.convite");
  if (c) c.hidden = false;
}

export {};
