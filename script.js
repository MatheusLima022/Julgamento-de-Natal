const $ = s => document.querySelector(s), app = $("#app");
const esc = s => s.replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const embaralha = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
let nomes = PARTICIPANTES, reus, maos, julgados;
try { const s = JSON.parse(localStorage.getItem("jdn-nomes")); if (Array.isArray(s) && s.length) nomes = s; } catch { }

function novaSessao() {
  maos = {}; for (const k in BANCO) maos[k] = embaralha(BANCO[k]);
  julgados = 0;
  reus = nomes.map((nome, i) => ({ nome, proc: `${101 + i * 7}/2026`, nivel: ["Alto", "Altíssimo", "Crítico", "Natalino", "Fora de controle"][Math.random() * 5 | 0], ficha: maos.fichas.pop(), caso: maos.acusacoes.pop(), fim: null }));
}

/* Áudio sintetizado: não precisa de arquivos nem de internet */
let ctx, som = true, musica = null;
function nota(f, dur = .2, tipo = "sine", vol = .15, quando = 0, fim = f) {
  ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + quando;
  o.type = tipo; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(fim, t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur);
}
const efeito = {
  abrir: () => nota(200, .5, "triangle", .15, 0, 700),
  suspense: () => [0, .25, .9, 1.15].forEach(t => nota(70, .2, "sine", .4, t, 45)),
  carimbo: () => { nota(160, .3, "square", .3, .2, 40); },
  revela: () => [392, 494, 587, 784].forEach((f, i) => nota(f, .7, "triangle", .15, i * .14)),
  alerta: () => [0, .3, .6].forEach(t => nota(880, .2, "sawtooth", .08, t, 440))
};
const toca = n => { if (som) try { efeito[n](); } catch { } };

/* Telas */
function tela(html, acoes = []) {
  app.innerHTML = html + `<div class="acoes"></div>`;
  for (const [texto, fn, off] of acoes) {
    const b = document.createElement("button");
    b.textContent = texto; b.onclick = fn; b.disabled = !!off;
    app.lastChild.append(b);
  }
  app.lastChild.querySelector("button:not(:disabled)")?.focus();
  scrollTo(0, 0);
}
const pasta = h => `<section class="pasta">${h}</section>`;

function abertura() {
  novaSessao();
  tela(`<h1>Tribunal Especial de Natal</h1><h3>${reus.length} suspeitos. Uma família. Inúmeros crimes contra a ceia.</h3><p>Documento confidencial. A sessão será registrada.</p>`,
    [["Iniciar a sessão", carregar], ["Editar participantes", editar]]);
}
function carregar() {
  toca("abrir");
  tela(`<h2>Abrindo arquivos confidenciais</h2><div class="barra"><i></i></div><p>Cruzando dados da churrasqueira, da geladeira e do grupo da família…</p>`);
  const marca = app.firstChild;
  setTimeout(() => { if (marca.isConnected) arquivo(); }, 2600);
}
function arquivo() {
  const falta = reus.filter(r => !r.fim);
  tela(`<h2>Arquivo dos acusados</h2><div class="grade">${reus.map((r, i) => `<button class="ficha ${r.fim ? "feito" : ""}" data-i="${i}" ${r.fim ? "disabled" : ""}><small>Processo ${r.proc}</small><strong>${esc(r.nome)}</strong><small>${r.ficha}</small><em>${r.fim ? r.fim.tipo.toUpperCase() : "Sob investigação. Suspeita: " + r.nivel}</em></button>`).join("")}</div>`,
    falta.length ? [["Sortear próximo réu", () => acusar(embaralha(falta)[0])]] : [["Abrir a audiência final", final]]);
  app.querySelectorAll(".ficha").forEach(b => b.onclick = () => acusar(reus[b.dataset.i]));
}
function acusar(r) {
  toca("abrir");
  r.drama ??= maos.dramas.pop(); r.defesa ??= maos.defesas.pop();
  tela(pasta(`<p>Processo ${r.proc}</p><h2>${esc(r.nome)}</h2><p>é acusado(a) de:</p><p class="grande"><b>${r.caso[0]}.</b></p>`),
    [["Apresentar a prova", () => provar(r)], ["Voltar", arquivo]]);
}
function provar(r) {
  toca("suspense");
  tela(pasta(`<h2>Prova nº 1</h2><p class="grande">${r.caso[1]}</p><p><i>“${r.drama}”</i></p>`), [["Ouvir a defesa", () => defender(r)]]);
}
function defender(r) {
  tela(pasta(`<h2>A defesa de ${esc(r.nome)}</h2><p class="grande">“${r.defesa}”</p><p>O acusado terá direito à defesa, embora ninguém esteja acreditando nela. Fale agora!</p>`), [["Chamar o júri", () => juri(r)]]);
}
function juri(r) {
  toca("suspense");
  tela(`<h2>Família, qual é o veredito?</h2><p>Levantem as mãos. A maioria decide o destino de ${esc(r.nome)}.</p>`,
    [["Culpado", "culpado"], ["Inocente", "inocente"], ["Arquivar", "arquivado"]].map(([t, k]) => [t, () => sentenciar(r, k), !maos[k].length]));
}
function sentenciar(r, tipo) {
  r.fim = { tipo, texto: maos[tipo].pop() }; julgados++;
  toca("carimbo");
  tela(pasta(`<h3>${esc(r.nome)}</h3><div class="carimbo ${tipo}">${tipo.toUpperCase()}</div><p class="grande">${tipo === "culpado" ? "Pena: " : ""}${r.fim.texto}</p>`),
    [["Voltar ao arquivo", () => { arquivo(); if (julgados % 2 === 0 && maos.surpresas.length) surpresa(); }]]);
}
function surpresa() {
  toca("alerta");
  const d = document.createElement("div");
  d.className = "alerta"; d.innerHTML = `<h2>${maos.surpresas.pop()}</h2><button>Cumprido, continuar</button>`;
  app.append(d); d.lastChild.onclick = () => d.remove(); d.lastChild.focus();
}
function final() {
  toca("alerta");
  tela(`<h2>Surgiu um último acusado</h2><p>Uma nova prova mostra que o verdadeiro culpado esteve no comando o tempo todo.</p>`, [["Revelar o culpado", () => {
    toca("suspense");
    tela(pasta(`<h2>O próprio Tribunal</h2><div class="carimbo">ARMAÇÃO</div><p class="grande">Não havia crime, prova nem lei natalina. Era tudo um plano para zoar a família inteira.</p><p>E funcionou.</p>`), [["Ler o encerramento", encerrar]]);
    setTimeout(() => toca("carimbo"), 1500);
  }]]);
}
function encerrar() {
  toca("revela");
  tela(`<h1>Feliz Natal a todos!</h1><p>E boas comidas!</p><div class="resumo">${reus.map(r => `<p><b>${esc(r.nome)}</b> (${r.fim.tipo}): ${r.fim.texto}</p>`).join("")}</div>`,
    [["Nova sessão", abertura]]);
  for (let i = 0; i < 70; i++) {
    const n = document.createElement("span");
    n.className = "neve"; n.textContent = "❄";
    n.style.cssText = `left:${Math.random() * 98}vw;animation-duration:${4 + Math.random() * 6}s;animation-delay:${Math.random() * 3}s`;
    app.append(n);
  }
}
function editar() {
  tela(`<h2>Participantes</h2><p>Um nome por linha (de 1 a 16).</p><textarea aria-label="Nomes">${esc(nomes.join("\n"))}</textarea><p id="erro" role="alert"></p>`, [["Salvar nomes", () => {
    const l = app.querySelector("textarea").value.split("\n").map(s => s.trim()).filter(Boolean);
    if (!l.length || l.length > 16) return $("#erro").textContent = "Informe de 1 a 16 nomes.";
    nomes = l; try { localStorage.setItem("jdn-nomes", JSON.stringify(l)); } catch { }
    abertura();
  }], ["Cancelar", abertura]]);
}

$("#bSom").onclick = e => { som = !som; e.target.textContent = "Sons: " + (som ? "ligados" : "desligados"); };
$("#bMus").onclick = e => {
  if (musica) { clearInterval(musica); musica = null; }
  else { let i = 0; const m = [220, 262, 330, 262, 175, 220, 262, 220]; musica = setInterval(() => nota(m[i++ % m.length], 1.4, "sine", .06), 700); }
  e.target.textContent = "Música: " + (musica ? "ligada" : "desligada");
};
$("#bTela").onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
$("#bArq").onclick = () => { if (confirm("Ir para o arquivo dos acusados?")) arquivo(); };
abertura();
