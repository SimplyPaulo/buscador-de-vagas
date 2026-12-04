// Servidor local (só no seu computador): http://localhost:3210
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { analisarVaga, montarCurriculo, bancoDeTopicos, pontuarATS, areasDoPerfil } from "./src/montador.mjs";
import { gerarDocx, gerarPdfComWord } from "./src/exportar.mjs";
import { normalizar } from "./src/texto.mjs";
import { dicionarioCompleto, registrarTermos, contarTermos } from "./src/dicionario.mjs";
import { todasAreas, AREAS_PADRAO } from "./src/areas.mjs";
import { extrairTexto, lerCurriculo } from "./src/leitor.mjs";
import { dataISO } from "./src/fontes/http.mjs";
import * as linkedin from "./src/fontes/linkedin.mjs";
import * as catho from "./src/fontes/catho.mjs";
import * as solides from "./src/fontes/solides.mjs";
import * as apinfo from "./src/fontes/apinfo.mjs";

const RAIZ = path.dirname(fileURLToPath(import.meta.url));
const DADOS = path.join(RAIZ, "dados");
// Pasta onde os currículos exportados são salvos (pode ser trocada em dados/config.json → "pastaSaida").
const pastaSaida = () => config().pastaSaida || path.join(RAIZ, "curriculos-gerados");
const PORTA = +process.env.PORT || 3210;
const FONTES = { linkedin, catho, solides, apinfo };

// ---------- armazenamento em arquivos JSON ----------
fs.mkdirSync(path.join(DADOS, "curriculos"), { recursive: true });
const ler = (arq, padrao) => { try { return JSON.parse(fs.readFileSync(path.join(DADOS, arq), "utf8")); } catch { return padrao; } };
const gravar = (arq, obj) => fs.writeFileSync(path.join(DADOS, arq), JSON.stringify(obj, null, 2));
const CONFIG_PADRAO = {
  fontes: ["linkedin", "catho", "solides", "apinfo"], soMinhasAreas: true,
  dias: 7, localLinkedin: "São Paulo, Brasil", cidadeUfCatho: "sao-paulo-sp", ufSolides: "SP", paginas: 1, aderenciaMinima: 25,
};
// Perfil em cache (relido só quando o arquivo muda). Sem perfil, usa um vazio até a pessoa importar o currículo.
const PERFIL_VAZIO = { nome: "", contato: "", local: "", competencias: [], experiencias: [], formacao: [], certificacoes: [], idiomas: [] };
let cachePerfil = { mtime: 0, dados: PERFIL_VAZIO };
function perfil() {
  const arq = path.join(DADOS, "perfil-base.json");
  const mtime = fs.existsSync(arq) ? fs.statSync(arq).mtimeMs : 0;
  if (mtime !== cachePerfil.mtime) {
    const p = mtime ? ler("perfil-base.json", PERFIL_VAZIO) : PERFIL_VAZIO;
    registrarTermos(p.termos_personalizados || {});
    cachePerfil = { mtime, dados: p };
  }
  return cachePerfil.dados;
}
const temPerfil = () => fs.existsSync(path.join(DADOS, "perfil-base.json"));
const areas = () => todasAreas(config());
// "MARIA DA SILVA SOUZA" → "Maria_Souza_Curriculo"
const nomeArquivo = () => {
  const p = (perfil().nome || "Meu").toLowerCase().split(/\s+/).filter(Boolean).map((x) => x[0].toUpperCase() + x.slice(1));
  return [p[0], p.length > 1 ? p.at(-1) : null, "Curriculo"].filter(Boolean).join("_").normalize("NFD").replace(/[̀-ͯ]/g, "");
};
const vagas = () => ler("vagas.json", {});
// Configuração: enquanto a pessoa não escolhe áreas, a busca usa as áreas detectadas no perfil dela.
function config() {
  const salvo = ler("config.json", {});
  const c = { ...CONFIG_PADRAO, ...salvo };
  const todas = todasAreas(c);
  c.areasSugeridas = areasDoPerfil(perfil(), todas);
  if (!salvo.areasBusca?.length) c.areasBusca = c.areasSugeridas.map((a) => a.id);
  if (!salvo.termos?.length) c.termos = [...new Set(c.areasBusca.flatMap((id) => todas[id]?.termos || []))];
  return c;
}
const arqCurriculo = (id) => `curriculos/${id}.json`;

const idVaga = (v) => `${v.fonte}-${v.idFonte}`.normalize("NFD").replace(/[^\w-]/g, "").slice(0, 80);
const nomePasta = (v) => `${v.empresa || "Empresa"} - ${v.titulo}`.replace(/[<>:"/\\|?*\x00-\x1f]/g, "").replace(/\s+/g, " ").trim().slice(0, 80);

function resumoVaga(v) {
  const a = analisarVaga(v, perfil(), areas());
  return { ...v, data: dataISO(v.data) || v.data, aderencia: a.aderencia, parcial: !v.descricao, area: a.area, alertas: a.alertas, faltando: a.faltando.slice(0, 5).map((f) => f.rotulo) };
}
const DETALHE = { LinkedIn: linkedin, Catho: catho };
const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- ações ----------
async function buscar(corpo) {
  const cfg = { ...config(), ...corpo };
  const base = vagas();
  const status = [];
  let novas = 0;
  const chave = (v) => normalizar(`${v.titulo}|${v.empresa}`).replace(/[^a-z0-9|]/g, "");
  const vistas = new Set(Object.values(base).map(chave));
  for (const nomeFonte of cfg.fontes) {
    const f = FONTES[nomeFonte];
    if (!f) continue;
    for (const termo of cfg.termos) {
      try {
        const achadas = await f.buscar(termo, { local: cfg.localLinkedin, cidadeUf: cfg.cidadeUfCatho, uf: cfg.ufSolides, paginas: cfg.paginas, dias: +cfg.dias || 7 });
        const palavras = normalizar(termo).split(" ").filter((p) => p.length > 3);
        let qtd = 0, foraDaArea = 0;
        for (const v of achadas) {
          const id = idVaga(v);
          if (base[id] || vistas.has(chave(v))) continue;
          vistas.add(chave(v));
          const tituloBate = palavras.some((p) => normalizar(v.titulo).includes(p));
          // Baixa a descrição agora (com pausa) para a aderência ser calculada sobre a vaga inteira.
          if (!v.descricao && DETALHE[v.fonte] && tituloBate && cfg.baixarDescricoes !== false) {
            try { v.descricao = await DETALHE[v.fonte].detalhar(v); } catch (e) { v.erroDescricao = e.message; }
            await pausa(v.fonte === "LinkedIn" ? 2500 : 1200);
          }
          const r = resumoVaga({ ...v, id, status: "nova", encontradaEm: new Date().toISOString() });
          if (!tituloBate && r.aderencia < cfg.aderenciaMinima) continue;
          // só guarda vagas das áreas escolhidas (ex.: quem é front-end não vê vagas de suporte)
          if (cfg.soMinhasAreas !== false && cfg.areasBusca?.length && !cfg.areasBusca.includes(r.area)) { foraDaArea++; continue; }
          base[id] = r; qtd++; novas++;
        }
        status.push({ fonte: nomeFonte, termo, qtd, foraDaArea });
      } catch (e) {
        status.push({ fonte: nomeFonte, termo, erro: e.message });
      }
    }
  }
  gravar("vagas.json", base);
  return { novas, total: Object.keys(base).length, status };
}

async function abrirVaga(id) {
  const base = vagas();
  const v = base[id];
  if (!v) throw Object.assign(new Error("Vaga não encontrada"), { codigo: 404 });
  const fonte = { LinkedIn: linkedin, Catho: catho }[v.fonte];
  if (!v.descricao && fonte) {
    try { v.descricao = await fonte.detalhar(v); } catch (e) { v.erroDescricao = e.message; }
  }
  base[id] = resumoVaga(v);
  gravar("vagas.json", base);
  return base[id];
}

function curriculo(id, regerar = false) {
  const v = vagas()[id];
  if (!v) throw Object.assign(new Error("Vaga não encontrada"), { codigo: 404 });
  const salvo = !regerar && ler(arqCurriculo(id), null);
  const novo = montarCurriculo(v, perfil(), areas());
  const c = salvo ? { ...salvo, analise: { ...novo.analise, ...pontuarATS(salvo, novo.analise) } } : novo;
  if (regerar) gravar(arqCurriculo(id), c);
  return { curriculo: c, banco: bancoDeTopicos(v, perfil(), areas()), editado: !!salvo };
}

async function exportar(id) {
  const v = vagas()[id];
  const c = ler(arqCurriculo(id), null) || montarCurriculo(v, perfil(), areas());
  const pasta = path.join(pastaSaida(), nomePasta(v));
  const docx = path.join(pasta, nomeArquivo() + ".docx");
  const pdf = path.join(pasta, nomeArquivo() + ".pdf");
  await gerarDocx(c, docx);
  const r = await gerarPdfComWord(docx, pdf);
  fs.writeFileSync(path.join(pasta, "vaga.txt"), `${v.titulo}\n${v.empresa}\n${v.local}\n${v.link}\n\n${v.descricao || ""}`);
  return { pasta, docx, pdf: r.ok ? pdf : null, ...r };
}

// ---------- HTTP ----------
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".svg": "image/svg+xml" };
const lerCorpo = (req) => new Promise((ok, falha) => {
  let s = ""; req.on("data", (d) => { s += d; if (s.length > 15e6) req.destroy(); });
  req.on("end", () => { try { ok(s ? JSON.parse(s) : {}); } catch { falha(Object.assign(new Error("JSON inválido"), { codigo: 400 })); } });
});

async function api(req, partes) {
  const [recurso, id, acao] = partes;
  const m = req.method;
  if (recurso === "config" && m === "GET") return config();
  if (recurso === "config" && m === "PUT") {
    // grava só o que a pessoa escolheu (as sugestões vêm sempre do perfil atual)
    const c = { ...ler("config.json", {}), ...(await lerCorpo(req)) };
    delete c.areasSugeridas;
    // áreas criadas na tela: as palavras-chave da área saem do nome e dos termos de busca
    for (const a of Object.values(c.areas || {}))
      if (!a.chaves?.length) a.chaves = Object.keys(contarTermos(normalizar(`${a.nome} ${a.titulo} ${a.termos.join(" ")}`)));
    gravar("config.json", c); return config();
  }
  if (recurso === "dicionario" && m === "GET") { perfil(); return dicionarioCompleto(); }
  if (recurso === "areas" && m === "GET") return areas();
  if (recurso === "perfil" && m === "GET") return { perfil: perfil(), existe: temPerfil() };
  if (recurso === "perfil" && m === "PUT") {
    const p = await lerCorpo(req);
    if (!Array.isArray(p.experiencias)) throw Object.assign(new Error("Perfil inválido: falta a lista \"experiencias\""), { codigo: 400 });
    const anterior = temPerfil() ? perfil() : null;
    if (anterior) { // guarda uma cópia do perfil anterior
      fs.mkdirSync(path.join(DADOS, "backups"), { recursive: true });
      fs.copyFileSync(path.join(DADOS, "perfil-base.json"), path.join(DADOS, "backups", `perfil-${Date.now()}.json`));
    }
    // outra pessoa (ou primeiro perfil): as áreas de busca voltam a ser as detectadas no currículo
    if (!anterior || normalizar(anterior.nome || "") !== normalizar(p.nome || "")) {
      const c = ler("config.json", {}); delete c.areasBusca; delete c.termos; gravar("config.json", c);
    }
    gravar("perfil-base.json", p); return { ok: true };
  }
  if (recurso === "importar" && m === "POST") {
    const b = await lerCorpo(req);
    const texto = b.texto ?? (await extrairTexto(Buffer.from(b.arquivo || "", "base64"), b.nome || ""));
    if (!texto || texto.trim().length < 50) throw Object.assign(new Error("Não consegui ler texto desse arquivo. Se for um PDF escaneado (imagem), use o PDF do LinkedIn ou um DOCX."), { codigo: 400 });
    return lerCurriculo(texto);
  }
  if (recurso === "importar-linkedin" && m === "POST") {
    const { url } = await lerCorpo(req);
    const perfilUrl = String(url || "").match(/linkedin\.com\/in\/[\w%-]+/i)?.[0];
    if (!perfilUrl) throw Object.assign(new Error("Link inválido. Use o formato linkedin.com/in/seu-nome"), { codigo: 400 });
    // O LinkedIn bloqueia a leitura de perfis por programas (resposta 999). O caminho confiável é o PDF do próprio LinkedIn.
    return { ok: false, url: "https://www." + perfilUrl + "/",
      instrucoes: ["Abra o seu perfil (link abaixo) logado no LinkedIn.", "Clique em \"Mais\" (abaixo da sua foto) → \"Salvar em PDF\".", "Volte aqui e envie esse PDF no campo \"Arquivo do currículo\"."] };
  }
  if (recurso === "buscar" && m === "POST") return buscar(await lerCorpo(req));
  if (recurso === "vagas" && !id && m === "GET") return Object.values(vagas()).map(resumoVaga).sort((a, b) => (a.parcial - b.parcial) || (b.aderencia - a.aderencia));
  if (recurso === "vagas" && !id && m === "POST") {
    const b = await lerCorpo(req);
    if (!b.titulo || !b.descricao) throw Object.assign(new Error("Informe ao menos título e descrição"), { codigo: 400 });
    const v = { fonte: "Manual", idFonte: Date.now().toString(36), titulo: b.titulo, empresa: b.empresa || "", local: b.local || "", link: b.link || "", descricao: b.descricao, data: new Date().toISOString().slice(0, 10), status: "nova" };
    v.id = idVaga(v);
    const base = vagas(); base[v.id] = resumoVaga(v); gravar("vagas.json", base); return base[v.id];
  }
  if (recurso === "vagas" && id && m === "GET") return abrirVaga(id);
  if (recurso === "vagas" && id && m === "PATCH") {
    const base = vagas(); const b = await lerCorpo(req);
    Object.assign(base[id], { status: b.status ?? base[id].status, descricao: b.descricao ?? base[id].descricao });
    base[id] = resumoVaga(base[id]); gravar("vagas.json", base); return base[id];
  }
  if (recurso === "vagas" && id && m === "DELETE") { const base = vagas(); delete base[id]; gravar("vagas.json", base); return { ok: true }; }
  if (recurso === "curriculo" && id && !acao && m === "GET") return curriculo(id);
  if (recurso === "curriculo" && id && acao === "regerar" && m === "POST") return curriculo(id, true);
  if (recurso === "curriculo" && id && !acao && m === "PUT") { const c = await lerCorpo(req); delete c.analise; gravar(arqCurriculo(id), c); return { ok: true }; }
  if (recurso === "curriculo" && id && acao === "exportar" && m === "POST") return exportar(id);
  if (recurso === "abrir-pasta" && id && m === "POST") {
    const pasta = path.join(pastaSaida(), nomePasta(vagas()[id]));
    if (fs.existsSync(pasta)) execFile("explorer.exe", [pasta]);
    return { ok: fs.existsSync(pasta) };
  }
  throw Object.assign(new Error("Rota não encontrada"), { codigo: 404 });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, "http://localhost");
  const partes = url.pathname.split("/").filter(Boolean).map(decodeURIComponent);
  try {
    if (partes[0] === "api") {
      const r = await api(req, partes.slice(1));
      res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
      return res.end(JSON.stringify(r));
    }
    const arq = path.join(RAIZ, "public", partes.length ? partes.join("/") : "index.html");
    if (!arq.startsWith(path.join(RAIZ, "public")) || !fs.existsSync(arq)) { res.writeHead(404); return res.end("404"); }
    res.writeHead(200, { "Content-Type": TIPOS[path.extname(arq)] || "application/octet-stream" });
    fs.createReadStream(arq).pipe(res);
  } catch (e) {
    res.writeHead(e.codigo || 500, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ erro: e.message }));
  }
}).listen(PORTA, "127.0.0.1", () => console.log(`Buscador de vagas rodando em http://localhost:${PORTA}`));
