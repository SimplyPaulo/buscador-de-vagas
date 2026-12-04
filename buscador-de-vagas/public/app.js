const $ = (s, el = document) => el.querySelector(s);
const esc = (s = "") => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const api = async (url, opts = {}) => {
  const r = await fetch("/api/" + url, { headers: { "Content-Type": "application/json" }, ...opts, body: opts.body && JSON.stringify(opts.body) });
  const j = await r.json();
  if (!r.ok) throw new Error(j.erro || r.statusText);
  return j;
};
const toast = (msg, ms = 3500) => { const t = $("#toast"); t.textContent = msg; t.classList.add("on"); clearTimeout(t._t); t._t = setTimeout(() => t.classList.remove("on"), ms); };

let VAGAS = [], ATUAL = null, CV = null, BANCO = null, DIC = {};
const STATUS = { nova: "Nova", interesse: "Interesse", candidatado: "Candidatado", descartada: "Descartada" };

// ---------------- lista ----------------
async function carregarVagas() { VAGAS = await api("vagas"); desenharLista(); }

const diasDesde = (iso) => (iso ? Math.floor((Date.now() - new Date(iso + "T12:00:00")) / 864e5) : 9998);
const quando = (iso) => { const d = diasDesde(iso); return d >= 9998 ? "data ?" : d <= 0 ? "hoje" : d === 1 ? "ontem" : `há ${d} dias`; };

function desenharLista() {
  const txt = $("#f-texto").value.toLowerCase(), fonte = $("#f-fonte").value, st = $("#f-status").value, min = +$("#f-min").value;
  const maxDias = +$("#f-dias").value, ordem = $("#f-ordem").value;
  const minhas = $("#f-minhas").checked && CONFIG.areasBusca?.length ? new Set(CONFIG.areasBusca) : null;
  const lista = VAGAS.filter((v) => (!minhas || minhas.has(v.area)) &&
    (!txt || `${v.titulo} ${v.empresa}`.toLowerCase().includes(txt)) && (!fonte || v.fonte === fonte) && v.aderencia >= min &&
    diasDesde(v.data) <= maxDias &&
    (st === "" || (st === "ativas" ? v.status !== "descartada" : v.status === st)));
  if (ordem === "data") lista.sort((a, b) => (b.data || "").localeCompare(a.data || "") || b.aderencia - a.aderencia);
  $("#contagem").textContent = `${lista.length} de ${VAGAS.length} vagas`;
  $("#vagas").innerHTML = lista.map((v) => `
    <li data-id="${esc(v.id)}" class="${v.id === ATUAL?.id ? "ativa" : ""} ${v.status}">
      <div class="t">${esc(v.titulo)}</div>
      <div class="e">${esc(v.empresa || "—")} · ${esc(v.local || "")} · <span class="${diasDesde(v.data) <= 2 ? "recente" : ""}">${quando(v.data)}</span></div>
      <div class="medidor"><span class="selo">${esc(v.fonte)}</span>${v.status !== "nova" ? `<span class="selo st">${STATUS[v.status]}</span>` : ""}
        <span class="barra"><i style="width:${v.parcial ? 0 : v.aderencia}%"></i></span><b title="${v.parcial ? "Descrição ainda não carregada" : ""}">${v.parcial ? "?" : v.aderencia + "%"}</b>${v.alertas?.length ? " ⚠" : ""}</div>
    </li>`).join("") || `<li class="vazio">Nenhuma vaga. Clique em "Buscar vagas".</li>`;
}
let CONFIG = {};
async function carregarConfig() {
  CONFIG = await api("config");
  const todas = await api("areas");
  $("#f-minhas-nomes").textContent = CONFIG.areasBusca?.length ? `(${CONFIG.areasBusca.map((id) => todas[id]?.nome.split(" /")[0] || id).join(", ")})` : "";
}
["#f-texto", "#f-fonte", "#f-status", "#f-min", "#f-dias", "#f-ordem", "#f-minhas"].forEach((s) => $(s).addEventListener("input", () => { $("#f-min-v").value = $("#f-min").value; desenharLista(); }));
$("#vagas").addEventListener("click", (e) => { const li = e.target.closest("li[data-id]"); if (li) abrirVaga(li.dataset.id); });

// ---------------- vaga ----------------
function destacar(texto, analise) {
  const ok = new Set(analise.encontrados.map((x) => x.id)), falta = new Set(analise.faltando.map((x) => x.id));
  const norm = texto.normalize("NFC").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
  if (norm.length !== texto.normalize("NFC").length) return esc(texto);
  const base = texto.normalize("NFC"), marcas = [];
  for (const [id, [, pads]] of Object.entries(DIC)) {
    const cls = ok.has(id) ? "ok" : falta.has(id) ? "falta" : null;
    if (!cls) continue;
    for (const p of pads) for (const m of norm.matchAll(new RegExp(p, "g"))) if (m[0].trim()) marcas.push([m.index, m.index + m[0].length, cls]);
  }
  marcas.sort((a, b) => a[0] - b[0]);
  let out = "", pos = 0;
  for (const [i, f, cls] of marcas) { if (i < pos) continue; out += esc(base.slice(pos, i)) + `<mark class="${cls}">${esc(base.slice(i, f))}</mark>`; pos = f; }
  return out + esc(base.slice(pos));
}

async function abrirVaga(id) {
  $("#painel-vaga").innerHTML = `<div class="vazio">Carregando a vaga…</div>`;
  try {
    ATUAL = await api("vagas/" + encodeURIComponent(id));
    const i = VAGAS.findIndex((v) => v.id === id); if (i >= 0) VAGAS[i] = ATUAL;
    desenharLista();
    await carregarCV();
    desenharVaga();
  } catch (e) { $("#painel-vaga").innerHTML = `<div class="aviso ruim">${esc(e.message)}</div>`; }
}

function desenharVaga() {
  const v = ATUAL, a = CV.analise;
  $("#painel-vaga").innerHTML = `
    <h2>${esc(v.titulo)}</h2>
    <div class="mini">${esc(v.empresa || "—")} · ${esc(v.local || "")} · ${esc(v.fonte)} · publicada ${quando(v.data)}${v.data ? ` (${v.data.split("-").reverse().join("/")})` : ""}</div>
    <div class="acoes">
      ${v.link ? `<a href="${esc(v.link)}" target="_blank" rel="noopener"><button>Abrir no site ↗</button></a>` : ""}
      ${Object.entries(STATUS).map(([k, n]) => `<button data-st="${k}" class="${v.status === k ? "primario" : ""}">${n}</button>`).join("")}
      <button id="btn-excluir" title="Remove da lista">Excluir</button>
    </div>
    <div class="medidor"><span>Aderência do perfil</span><span class="barra"><i style="width:${a.aderencia}%"></i></span><b>${a.aderencia}%</b><span class="selo">área: ${a.area}</span></div>
    ${a.alertas.map((t) => `<div class="aviso">⚠ ${esc(t)}</div>`).join("")}
    <div class="mini">Você tem (já está no currículo):</div>
    <div class="chips">${a.encontrados.map((x) => `<span class="chip ok">${esc(x.rotulo)}</span>`).join("") || "<span class='mini'>—</span>"}</div>
    <div class="mini">A vaga pede e não está no seu perfil (não entra no currículo):</div>
    <div class="chips">${a.faltando.map((x) => `<span class="chip falta">${esc(x.rotulo)}</span>`).join("") || "<span class='mini'>nada 🎉</span>"}</div>
    ${v.descricao ? `<div class="desc">${destacar(v.descricao, a)}</div>` : `
      <div class="aviso">Não consegui carregar a descrição${v.erroDescricao ? ` (${esc(v.erroDescricao)})` : ""}. Abra a vaga no site, copie o texto e cole aqui:</div>
      <textarea id="desc-manual" rows="10"></textarea><button id="salvar-desc" class="primario">Usar esta descrição</button>`}`;
}

$("#painel-vaga").addEventListener("click", async (e) => {
  const st = e.target.closest("[data-st]")?.dataset.st;
  if (st) { ATUAL = await api("vagas/" + encodeURIComponent(ATUAL.id), { method: "PATCH", body: { status: st } }); atualizarNaLista(); desenharVaga(); }
  if (e.target.id === "btn-excluir" && confirm("Excluir esta vaga da lista?")) {
    await api("vagas/" + encodeURIComponent(ATUAL.id), { method: "DELETE" });
    VAGAS = VAGAS.filter((v) => v.id !== ATUAL.id); ATUAL = null; desenharLista();
    $("#painel-vaga").innerHTML = `<div class="vazio">Vaga excluída.</div>`; $("#folha").innerHTML = ""; $("#banco").innerHTML = "";
  }
  if (e.target.id === "salvar-desc") {
    const d = $("#desc-manual").value.trim(); if (!d) return;
    ATUAL = await api("vagas/" + encodeURIComponent(ATUAL.id), { method: "PATCH", body: { descricao: d } });
    atualizarNaLista(); await api(`curriculo/${encodeURIComponent(ATUAL.id)}/regerar`, { method: "POST" }); await carregarCV(); desenharVaga();
  }
});
const atualizarNaLista = () => { const i = VAGAS.findIndex((v) => v.id === ATUAL.id); if (i >= 0) VAGAS[i] = ATUAL; desenharLista(); };

// ---------------- currículo ----------------
async function carregarCV() {
  const r = await api("curriculo/" + encodeURIComponent(ATUAL.id));
  CV = r.curriculo; BANCO = r.banco;
  $("#status-cv").textContent = r.editado ? "Com suas edições (salvas automaticamente)" : "Montado automaticamente pela vaga";
  desenharCV(); desenharBanco();
}

const ed = (path, txt, tag = "span", cls = "") => `<${tag} class="${cls}" contenteditable="plaintext-only" spellcheck="true" data-path="${path}">${esc(txt)}</${tag}>`;
function desenharCV() {
  const c = CV;
  $("#folha").innerHTML = `
    ${ed("nome", c.nome, "h1")}
    ${ed("titulo", c.titulo, "p", "centro")}
    ${ed("contato", c.contato, "p", "centro")}
    <h3>RESUMO PROFISSIONAL</h3>${ed("resumo", c.resumo, "p", "just")}
    <h3>COMPETÊNCIAS</h3>${c.competencias.map(([k, v], i) => `<p><b>${ed(`competencias.${i}.0`, k)}:</b> ${ed(`competencias.${i}.1`, v)}</p>`).join("")}
    <h3>EXPERIÊNCIA PROFISSIONAL</h3>
    ${c.experiencias.map((e, i) => `
      ${ed(`experiencias.${i}.cargo`, e.cargo, "p", "cargo")}
      <p class="emp">${ed(`experiencias.${i}.empresa`, e.empresa)} | ${ed(`experiencias.${i}.periodo`, e.periodo)}</p>
      <ul>${e.itens.map((t, j) => `<li><button class="x" data-del="experiencias.${i}.itens.${j}" title="Remover">×</button>${ed(`experiencias.${i}.itens.${j}`, t)}</li>`).join("")}</ul>
      <button class="add" data-add="experiencias.${i}.itens">+ tópico</button>`).join("")}
    <h3>FORMAÇÃO ACADÊMICA</h3>${c.formacao.map(([k, v], i) => `<p><b>${ed(`formacao.${i}.0`, k)}</b> — ${ed(`formacao.${i}.1`, v)}</p>`).join("")}
    ${c.certificacoes.length ? `<h3>CERTIFICAÇÕES</h3><ul>${c.certificacoes.map((t, j) => `<li><button class="x" data-del="certificacoes.${j}">×</button>${ed(`certificacoes.${j}`, t)}</li>`).join("")}</ul>` : ""}
    <h3>IDIOMAS</h3>${c.idiomas.map((t, j) => ed(`idiomas.${j}`, t, "p")).join("")}
    <div class="limite"></div>`;
  medirPagina(); atualizarATS();
}

// Nota ATS ao vivo: mesma base (termos e pesos) usada na aderência da vaga.
const normalizar = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, " ");
const textoCV = (c) => [c.titulo, c.resumo, ...c.competencias.flat(), ...c.experiencias.flatMap((e) => [e.cargo, e.empresa, ...e.itens]),
  ...c.formacao.flat(), ...c.certificacoes, ...c.idiomas].join("\n");
function atualizarATS() {
  const a = CV.analise, r = a.relev || {};
  const txt = normalizar(textoCV(CV));
  const presente = (id) => DIC[id]?.[1].some((p) => new RegExp(p).test(txt));
  const total = Object.values(r).reduce((x, y) => x + y, 0) || 1;
  const cobertos = Object.keys(r).filter(presente);
  const ats = Math.round((100 * cobertos.reduce((x, id) => x + r[id], 0)) / total);
  const maxIds = new Set([...a.encontrados.map((e) => e.id), ...cobertos]);
  const max = Math.round((100 * [...maxIds].reduce((x, id) => x + r[id], 0)) / total);
  const faltam = a.encontrados.filter((e) => !presente(e.id));
  $("#ats").hidden = false;
  $("#ats").innerHTML = `
    <div class="medidor"><b>ATS do currículo</b><span class="barra"><i class="${ats >= max ? "ok" : ""}" style="width:${ats}%"></i></span>
      <b>${ats}%</b><span class="mini">máximo com seu perfil: ${max}%</span></div>
    ${faltam.length ? `<div class="mini">Você tem, mas não está escrito no currículo (o ATS não vai achar):</div>
      <div class="chips">${faltam.map((f) => `<span class="chip falta">${esc(f.rotulo)}</span>`).join("")}</div>`
      : `<div class="mini">Todas as palavras-chave da vaga que você tem estão no currículo.</div>`}`;
}

function medirPagina() {
  const f = $("#folha"), lim = $(".limite", f);
  const ultimo = [...f.children].filter((x) => !x.classList.contains("limite")).at(-1);
  const fim = ultimo.offsetTop + ultimo.offsetHeight, max = lim.offsetTop - parseFloat(getComputedStyle(f).paddingBottom);
  const av = $("#aviso-pagina");
  if (fim > max) { av.hidden = false; av.className = "aviso ruim"; av.textContent = "Passou de 1 página: remova ou encurte tópicos (o fim da página está marcado em vermelho)."; }
  else { av.hidden = false; av.className = "aviso"; av.textContent = `Cabe em 1 página (sobra ${Math.round(100 - (100 * fim) / max)}%). A contagem final é conferida pelo Word ao exportar.`; }
}

const pegar = (path) => path.split(".").reduce((o, k) => o[k], CV);
const definir = (path, val) => { const ks = path.split("."); const ult = ks.pop(); ks.reduce((o, k) => o[k], CV)[ult] = val; };
let timerSalvar;
function salvarDepois() {
  $("#status-cv").textContent = "Salvando…";
  clearTimeout(timerSalvar);
  timerSalvar = setTimeout(async () => { await api("curriculo/" + encodeURIComponent(ATUAL.id), { method: "PUT", body: CV }); $("#status-cv").textContent = "Com suas edições (salvas automaticamente)"; }, 600);
}
$("#folha").addEventListener("input", (e) => { const p = e.target.dataset.path; if (p) { definir(p, e.target.textContent); salvarDepois(); medirPagina(); atualizarATS(); } });
$("#folha").addEventListener("click", (e) => {
  const del = e.target.dataset.del, add = e.target.dataset.add;
  if (del) { const ks = del.split("."); const i = +ks.pop(); pegar(ks.join(".")).splice(i, 1); }
  else if (add) pegar(add).push("Novo tópico — clique para editar.");
  else return;
  salvarDepois(); desenharCV(); desenharBanco();
});

function desenharBanco() {
  const usado = new Set([...CV.experiencias.flatMap((e) => e.itens), ...CV.certificacoes]);
  $("#banco").innerHTML = BANCO.experiencias.map((e, i) => `<h4>${esc(e.empresa)}</h4>` +
    e.itens.map((it) => ({ ...it })).sort((a, b) => b.pontos - a.pontos).map((it) =>
      `<label><input type="checkbox" data-exp="${i}" data-txt="${esc(it.texto)}" ${usado.has(it.texto) ? "checked" : ""}> <span>${esc(it.texto)}</span><span class="pts">${it.pontos} pts</span></label>`).join("")).join("") +
    `<h4>Certificações</h4>` + BANCO.certificacoes.map((c) =>
      `<label><input type="checkbox" data-cert="1" data-txt="${esc(c.texto)}" ${usado.has(c.texto) ? "checked" : ""}> <span>${esc(c.texto)}</span><span class="pts">${c.pontos} pts</span></label>`).join("");
}
$("#banco").addEventListener("change", (e) => {
  const t = e.target.dataset.txt;
  const lista = e.target.dataset.cert ? CV.certificacoes : CV.experiencias[+e.target.dataset.exp].itens;
  if (e.target.checked) {
    // insere respeitando a ordem do perfil base
    const ordem = e.target.dataset.cert ? BANCO.certificacoes.map((c) => c.texto) : BANCO.experiencias[+e.target.dataset.exp].itens.map((x) => x.texto);
    lista.push(t); lista.sort((a, b) => (ordem.indexOf(a) + 1 || 999) - (ordem.indexOf(b) + 1 || 999));
  } else { const i = lista.indexOf(t); if (i >= 0) lista.splice(i, 1); }
  salvarDepois(); desenharCV();
});

$("#btn-regerar").onclick = async () => { if (!ATUAL || !confirm("Remontar o currículo pela vaga? Suas edições serão descartadas.")) return; await api(`curriculo/${encodeURIComponent(ATUAL.id)}/regerar`, { method: "POST" }); await carregarCV(); };
$("#btn-imprimir").onclick = () => ATUAL && window.print();
$("#btn-exportar").onclick = async () => {
  if (!ATUAL) return;
  clearTimeout(timerSalvar); await api("curriculo/" + encodeURIComponent(ATUAL.id), { method: "PUT", body: CV });
  toast("Gerando DOCX e PDF (o Word pode levar alguns segundos)…", 20000);
  try {
    const r = await api(`curriculo/${encodeURIComponent(ATUAL.id)}/exportar`, { method: "POST" });
    toast(r.ok ? `Pronto! ${r.paginas} página(s). Salvo em: ${r.pasta}` : `DOCX salvo em ${r.pasta}. ${r.erro}`, 9000);
    if (r.ok && r.paginas > 1) alert("O Word contou mais de 1 página. Remova um ou dois tópicos e exporte de novo.");
    api("abrir-pasta/" + encodeURIComponent(ATUAL.id), { method: "POST" });
  } catch (e) { toast("Erro: " + e.message, 8000); }
};

// ---------------- modais ----------------
// ---------- áreas ----------
let AREAS = {};
async function desenharAreas(selecionadas) {
  AREAS = await api("areas");
  $("#b-areas").innerHTML = Object.entries(AREAS).map(([id, a]) =>
    `<label title="${esc(a.termos.join(", "))}"><input type="checkbox" value="${esc(id)}" ${selecionadas.includes(id) ? "checked" : ""}> ${esc(a.nome)}</label>`).join("");
}
$("#b-areas").addEventListener("change", (e) => {
  const a = AREAS[e.target.value]; if (!a) return;
  const atuais = $("#b-termos").value.split("\n").map((s) => s.trim()).filter(Boolean);
  const novos = e.target.checked ? [...new Set([...atuais, ...a.termos])] : atuais.filter((t) => !a.termos.includes(t));
  $("#b-termos").value = novos.join("\n");
});
$("#na-salvar").onclick = async () => {
  const nome = $("#na-nome").value.trim(), termos = $("#na-termos").value.split(",").map((s) => s.trim()).filter(Boolean);
  if (!nome || !termos.length) return toast("Preencha o nome e pelo menos um termo de busca.");
  const id = "x_" + nome.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "_");
  const c = await api("config");
  await api("config", { method: "PUT", body: { areas: { ...(c.areas || {}), [id]: { nome, titulo: $("#na-titulo").value.trim() || nome, termos } } } });
  const sel = [...document.querySelectorAll("#b-areas input:checked")].map((x) => x.value);
  await desenharAreas([...sel, id]);
  $("#b-termos").value = [...new Set([...$("#b-termos").value.split("\n").filter(Boolean), ...termos])].join("\n");
  ["#na-nome", "#na-titulo", "#na-termos"].forEach((s) => ($(s).value = ""));
  toast(`Área "${nome}" criada.`);
};

document.querySelectorAll("[data-abrir]").forEach((b) => (b.onclick = async () => {
  if (b.dataset.abrir === "modal-busca") {
    const c = await api("config");
    await desenharAreas(c.areasBusca || []);
    $("#b-sugeridas").textContent = c.areasSugeridas?.length ? `Sugeridas pelo seu perfil: ${c.areasSugeridas.map((a) => a.nome).join(", ")}` : "";
    $("#b-so-areas").checked = c.soMinhasAreas !== false;
    $("#b-termos").value = c.termos.join("\n"); $("#b-local").value = c.localLinkedin; $("#b-catho").value = c.cidadeUfCatho; $("#b-paginas").value = c.paginas; $("#b-dias").value = c.dias || 7;
    document.querySelectorAll("[name=fonte]").forEach((x) => (x.checked = c.fontes.includes(x.value)));
    $("#b-resultado").hidden = true;
  }
  $("#" + b.dataset.abrir).showModal();
}));

$("#b-ir").onclick = async (e) => {
  e.preventDefault();
  const cfg = {
    termos: $("#b-termos").value.split("\n").map((s) => s.trim()).filter(Boolean),
    areasBusca: [...document.querySelectorAll("#b-areas input:checked")].map((x) => x.value),
    soMinhasAreas: $("#b-so-areas").checked,
    fontes: [...document.querySelectorAll("[name=fonte]:checked")].map((x) => x.value),
    localLinkedin: $("#b-local").value, cidadeUfCatho: $("#b-catho").value.trim(), paginas: +$("#b-paginas").value || 1, dias: +$("#b-dias").value || 7,
  };
  await api("config", { method: "PUT", body: cfg });
  await carregarConfig(); desenharLista();
  const btn = $("#b-ir"); btn.disabled = true; btn.textContent = "Buscando…";
  const out = $("#b-resultado"); out.hidden = false; out.textContent = "Buscando… isso pode levar alguns minutos.";
  try {
    const r = await api("buscar", { method: "POST", body: cfg });
    out.textContent = `${r.novas} vagas novas (total ${r.total}).\n\n` + r.status.map((s) => `${s.fonte} · ${s.termo}: ${s.erro ? "ERRO " + s.erro : s.qtd + " novas" + (s.foraDaArea ? ` (${s.foraDaArea} de outras áreas descartadas)` : "")}`).join("\n");
    await carregarVagas();
  } catch (err) { out.textContent = "Erro: " + err.message; }
  btn.disabled = false; btn.textContent = "Buscar";
};

$("#form-colar").addEventListener("submit", async (e) => {
  if (e.submitter?.value === "cancel") return;
  const dados = Object.fromEntries(new FormData(e.target));
  try { const v = await api("vagas", { method: "POST", body: dados }); e.target.reset(); await carregarVagas(); abrirVaga(v.id); }
  catch (err) { toast("Erro: " + err.message); }
});

// ---------- perfil e importação ----------
async function abrirPerfil() {
  const r = await api("perfil");
  $("#p-boasvindas").hidden = r.existe;
  $("#p-json").value = r.existe ? JSON.stringify(r.perfil, null, 2) : "";
  $("#p-erro").textContent = ""; $("#p-import-res").innerHTML = ""; $("#p-arquivo").value = "";
  $("#modal-perfil").showModal();
}
$("#btn-perfil").onclick = abrirPerfil;

$("#p-arquivo").addEventListener("change", async (e) => {
  const f = e.target.files[0]; if (!f) return;
  $("#p-import-res").textContent = "Lendo o arquivo…";
  try {
    const b64 = await new Promise((ok, falha) => { const r = new FileReader(); r.onload = () => ok(r.result.split(",")[1]); r.onerror = falha; r.readAsDataURL(f); });
    const r = await api("importar", { method: "POST", body: { nome: f.name, arquivo: b64 } });
    const p = r.perfil;
    $("#p-json").value = JSON.stringify(p, null, 2);
    $("#p-import-res").innerHTML = `
      <b>Lido:</b> ${esc(p.nome || "(sem nome)")} · ${p.experiencias.length} experiência(s), ${p.experiencias.reduce((a, x) => a + x.itens.length, 0)} tópicos ·
      ${p.competencias.reduce((a, g) => a + g.itens.length, 0)} competências · ${p.formacao.length} formação · ${p.certificacoes.length} certificações · ${p.idiomas.length} idiomas.
      ${r.avisos.length ? `<div class="aviso">Confira antes de salvar:<ol>${r.avisos.map((a) => `<li>${esc(a)}</li>`).join("")}</ol></div>` : ""}
      <div>Revise o texto abaixo e clique em <b>Salvar</b>. (Ainda não foi salvo; seu perfil anterior ganha uma cópia de segurança.)</div>`;
  } catch (err) { $("#p-import-res").innerHTML = `<div class="aviso ruim">${esc(err.message)}</div>`; }
});

$("#p-link-ir").onclick = async () => {
  try {
    const r = await api("importar-linkedin", { method: "POST", body: { url: $("#p-link").value } });
    $("#p-import-res").innerHTML = `<div class="aviso">O LinkedIn não deixa programas lerem perfis direto pelo link. Faça assim (leva 1 minuto):
      <ol>${r.instrucoes.map((i) => `<li>${esc(i)}</li>`).join("")}</ol>
      <a href="${esc(r.url)}" target="_blank" rel="noopener">Abrir meu perfil no LinkedIn ↗</a></div>`;
  } catch (err) { $("#p-import-res").innerHTML = `<div class="aviso ruim">${esc(err.message)}</div>`; }
};

$("#form-perfil").addEventListener("submit", async (e) => {
  if (e.submitter?.value === "cancel") return;
  e.preventDefault();
  try {
    await api("perfil", { method: "PUT", body: JSON.parse($("#p-json").value) });
    $("#modal-perfil").close(); DIC = await api("dicionario"); await carregarConfig(); await carregarVagas();
    toast("Perfil salvo. Os currículos das vagas passam a usar o perfil novo (use \"Remontar\" nas que você já editou).");
  } catch (err) { $("#p-erro").textContent = "Não salvei: " + err.message; }
});

DIC = await api("dicionario");
await carregarConfig();
await carregarVagas();
if (!(await api("perfil")).existe) abrirPerfil();
