// Leitor de currículo (sem IA): PDF, DOCX ou TXT → perfil base.
// Entende currículos comuns e o PDF que o LinkedIn gera em "Mais → Salvar em PDF".
import { normalizar } from "./texto.mjs";
import { contarTermos, DICIONARIO } from "./dicionario.mjs";

// ---------- 1. extrair texto ----------
export async function extrairTexto(buffer, nomeArquivo = "") {
  const ext = nomeArquivo.toLowerCase().split(".").pop();
  if (ext === "pdf") return pdfParaTexto(buffer);
  if (ext === "docx") {
    const mammoth = (await import("mammoth")).default;
    return (await mammoth.extractRawText({ buffer })).value;
  }
  return buffer.toString("utf8");
}

async function pdfParaTexto(buffer) {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const doc = await pdfjs.getDocument({ data: new Uint8Array(buffer), useSystemFonts: true, isEvalSupported: false }).promise;
  const linhas = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const pag = await doc.getPage(n);
    const { items } = await pag.getTextContent();
    let atual = "", ultimoY = null;
    for (const it of items) {
      const y = Math.round(it.transform[5]);
      if (ultimoY !== null && Math.abs(y - ultimoY) > 2 && atual.trim()) { linhas.push(atual.trim()); atual = ""; }
      atual += it.str;
      ultimoY = y;
      if (it.hasEOL && atual.trim()) { linhas.push(atual.trim()); atual = ""; ultimoY = null; }
    }
    if (atual.trim()) linhas.push(atual.trim());
  }
  // remove rodapés do LinkedIn ("Page 1 of 3")
  return linhas.filter((l) => !/^(page|página) \d+ (of|de) \d+$/i.test(l)).join("\n");
}

// ---------- 2. separar seções ----------
const SECOES = {
  resumo: ["resumo", "resumo profissional", "sobre", "sobre mim", "perfil", "perfil profissional", "objetivo", "summary", "about"],
  experiencia: ["experiencia", "experiencias", "experiencia profissional", "experiencias profissionais", "historico profissional", "experience", "work experience"],
  formacao: ["formacao", "formacao academica", "educacao", "escolaridade", "education"],
  competencias: ["competencias", "habilidades", "principais competencias", "conhecimentos", "competencias tecnicas", "skills", "top skills", "hard skills", "habilidades tecnicas"],
  certificacoes: ["certificacoes", "certificados", "cursos", "cursos e certificacoes", "licencas e certificados", "certifications", "licenses & certifications"],
  idiomas: ["idiomas", "languages", "linguas"],
  contato: ["contato", "contact", "dados pessoais"],
  outros: ["projetos", "projects", "honors-awards", "premios", "publicacoes", "publications", "voluntariado", "atividades complementares"],
};
const tituloSecao = (linha) => {
  const n = normalizar(linha).replace(/[:•\-–|]/g, " ").replace(/\s+/g, " ").trim();
  if (n.length > 40) return null;
  for (const [sec, nomes] of Object.entries(SECOES)) if (nomes.includes(n)) return sec;
  return null;
};

function secoes(texto) {
  const s = { topo: [] };
  let atual = "topo";
  for (const l of texto.split(/\r?\n/).map((x) => x.trim())) {
    const t = tituloSecao(l);
    if (t) { atual = t; s[t] ??= []; continue; }
    if (l) s[atual].push(l);
  }
  return s;
}

// ---------- 3. datas ----------
const MESES = { jan: 1, janeiro: 1, january: 1, fev: 2, fevereiro: 2, feb: 2, february: 2, mar: 3, marco: 3, march: 3, abr: 4, abril: 4, apr: 4, april: 4,
  mai: 5, maio: 5, may: 5, jun: 6, junho: 6, june: 6, jul: 7, julho: 7, july: 7, ago: 8, agosto: 8, aug: 8, august: 8, set: 9, setembro: 9, sep: 9, sept: 9, september: 9,
  out: 10, outubro: 10, oct: 10, october: 10, nov: 11, novembro: 11, november: 11, dez: 12, dezembro: 12, dec: 12, december: 12 };
const NOME_MES = Object.keys(MESES).sort((a, b) => b.length - a.length).join("|");
const PONTO = `(?:(?:${NOME_MES})\\.?\\s*(?:de\\s*)?\\d{4}|\\d{1,2}\\s*/\\s*\\d{4}|\\d{4})`;
const ATUAL = "(?:o momento|momento|atual|atualmente|presente|present|hoje|now|current)";
const RE_PERIODO = new RegExp(`(${PONTO})\\s*(?:-|–|—|a|ate|to)\\s*(${PONTO}|${ATUAL})`);

const mesAno = (s) => {
  const n = normalizar(s).replace(/\./g, "");
  if (new RegExp(`^${ATUAL}$`).test(n)) return "Atual";
  let m = n.match(/(\d{1,2})\s*\/\s*(\d{4})/); if (m) return `${m[1].padStart(2, "0")}/${m[2]}`;
  m = n.match(new RegExp(`(${NOME_MES})\\s*(?:de\\s*)?(\\d{4})`)); if (m) return `${String(MESES[m[1]]).padStart(2, "0")}/${m[2]}`;
  m = n.match(/\d{4}/); return m ? m[0] : s;
};
function periodo(linha) {
  const m = normalizar(linha).match(RE_PERIODO);
  return m ? { texto: `${mesAno(m[1])} – ${mesAno(m[2])}`, bruto: m[0] } : null;
}

// ---------- 4. experiências ----------
const CARGO = /\b(analista|desenvolvedor|desenvolvedora|developer|engenheir|engineer|assistente|auxiliar|estagiari|intern|aprendiz|tecnic|gerente|manager|coordenador|consultor|consultant|especialista|specialist|atendente|operador|supervisor|designer|cientista|scientist|lider|lead|head|diretor|programador|arquitet|vendedor|representante|agente|monitor|professor|instrutor|trainee|freelancer|socio|fundador|founder|ceo|cto|executiv|recepcionista|secretari)/;
const ehLocal = (l) => /brasil|brazil|regiao|remoto|remote|hibrido|hybrid|presencial|on-?site|,\s*[a-z]{2}$|sao paulo|rio de janeiro/i.test(normalizar(l)) && l.length < 70 && !/[.;]$/.test(l);
const ehTopico = (l) => /^[•●▪◦\-*–]\s*/.test(l);
const semMarcador = (l) => l.replace(/^[•●▪◦\-*–]\s*/, "").trim();

function separarCargoEmpresa(linhas) {
  if (linhas.length === 1) {
    const partes = linhas[0].split(/\s+(?:-|–|—|\||@|na|no|at|em)\s+/);
    if (partes.length >= 2) linhas = [partes[0], partes.slice(1).join(" - ")];
    else return { cargo: linhas[0], empresa: "" };
  }
  const [a, b] = linhas.slice(-2);
  const aCargo = CARGO.test(normalizar(a)), bCargo = CARGO.test(normalizar(b));
  if (bCargo && !aCargo) return { cargo: b, empresa: a }; // formato LinkedIn: Empresa / Cargo
  return { cargo: a, empresa: b };
}

function topicos(linhas) {
  const blocos = [];
  for (const l of linhas) {
    if (ehTopico(l) || !blocos.length || /[.;:!]$/.test(blocos.at(-1)) || /^[A-ZÁÉÍÓÚÂÊÔÃÕÇ]/.test(l) && blocos.at(-1).length > 90)
      blocos.push(semMarcador(l));
    else blocos[blocos.length - 1] += " " + l;
  }
  // parágrafos longos viram frases
  return blocos.flatMap((b) => (b.length > 230 ? b.match(/[^.!?]+[.!?]+/g) || [b] : [b]))
    .map((t) => t.trim().replace(/\s+/g, " ")).filter((t) => t.length >= 20).slice(0, 12)
    .map((t) => (/[.!?]$/.test(t) ? t : t + "."));
}

function experiencias(linhas) {
  const idxDatas = linhas.map((l, i) => (periodo(l) ? i : -1)).filter((i) => i >= 0);
  const exps = [];
  idxDatas.forEach((i, k) => {
    const p = periodo(linhas[i]);
    // remove o período da linha usando a posição na versão normalizada (mesmo tamanho, sem acentos)
    const original = linhas[i].replace(/\s+/g, " ");
    const pos = normalizar(original).indexOf(p.bruto);
    const resto = (pos >= 0 ? original.slice(0, pos) + original.slice(pos + p.bruto.length) : "")
      .replace(/\(.*?\)|·|\|/g, " ").replace(/\s+/g, " ").trim();
    const inicioBloco = k === 0 ? 0 : idxDatas[k - 1] + 1;
    // cabeçalho: até 2 linhas curtas logo antes da data (sem ser tópico nem descrição)
    const cab = [];
    for (let j = i - 1; j >= inicioBloco && cab.length < 2; j--) {
      const l = linhas[j];
      if (ehTopico(l) || l.length > 90 || /[.;]$/.test(l) || /^\d+ (anos?|mes|meses|years?|months?)/i.test(normalizar(l))) break;
      cab.unshift(l);
    }
    if (resto && resto.length > 2) cab.push(resto);
    const { cargo, empresa } = separarCargoEmpresa(cab.length ? cab : ["Cargo"]);
    const fim = k + 1 < idxDatas.length ? idxDatas[k + 1] : linhas.length;
    let desc = linhas.slice(i + 1, fim);
    if (desc[0] && ehLocal(desc[0])) desc = desc.slice(1);
    // as linhas de cabeçalho do próximo bloco não são descrição
    if (k + 1 < idxDatas.length) {
      let corta = 0;
      for (let j = desc.length - 1; j >= 0 && corta < 2; j--) { if (ehTopico(desc[j]) || desc[j].length > 90 || /[.;]$/.test(desc[j])) break; corta++; }
      desc = desc.slice(0, desc.length - corta);
    }
    exps.push({ cargo: cargo.trim(), empresa: empresa.trim(), periodo: p.texto, max: 5, itens: topicos(desc).map((texto) => ({ texto, tags: [] })) });
  });
  return exps;
}

// ---------- 5. formação, competências, certificações ----------
const GRAU = /bacharel|tecnolog|graduac|licenciatura|pos-?gradua|mba|mestrado|doutorado|tecnico em|ensino (medio|superior)|curso|bachelor|master|degree|associate|engenharia|ciencia|analise e desenvolvimento|sistemas de informacao|administracao/;
function formacao(linhas) {
  const r = [];
  for (let i = 0; i < linhas.length; i++) {
    const n = normalizar(linhas[i]);
    if (!GRAU.test(n)) continue;
    const p = periodo(linhas[i]) || periodo(linhas[i + 1] || "");
    let curso = linhas[i].replace(/\(.*?\)|·.*$/g, "").replace(RE_PERIODO, "").trim().replace(/[,\s]+$/, "");
    let inst = i > 0 && !GRAU.test(normalizar(linhas[i - 1])) && !periodo(linhas[i - 1]) ? linhas[i - 1] : "";
    const partes = curso.split(/\s+[—–]\s+/); // "Curso — Instituição | ..." numa linha só
    if (partes.length > 1) { curso = partes[0]; inst = partes.slice(1).join(" ").split("|")[0].trim(); }
    const andamento = p && /Atual/.test(p.texto) || (p && +p.texto.slice(-4) >= new Date().getFullYear() && /cursando|andamento/.test(n));
    r.push({ curso, detalhe: [inst, p ? (andamento ? `Conclusão prevista: ${p.texto.split(" – ")[1]}` : p.texto) : ""].filter(Boolean).join(" | "), tags: [], fixo: r.length === 0 });
  }
  return r.length ? r : linhas.slice(0, 2).map((l, i) => ({ curso: l, detalhe: "", tags: [], fixo: i === 0 }));
}

const GRUPOS = {
  "Desenvolvimento": ["csharp", "dotnet", "node", "javascript", "typescript", "python", "java", "html_css", "react", "angular", "vue", "nextjs", "tailwind", "spring", "django", "express", "api", "graphql", "git", "clean_code", "testes", "testes_unit", "flutter", "mobile", "linguagens_outras", "desenvolvimento", "postman", "microsservicos"],
  "Dados": ["sql", "postgresql", "mysql_oracle", "nosql", "banco_dados", "excel", "excel_avancado", "dados", "relatorios", "power_bi", "tableau", "pandas", "etl", "machine_learning", "estatistica", "logs"],
  "Infraestrutura e Cloud": ["aws", "azure", "cloud", "docker", "kubernetes", "ci_cd", "terraform", "linux", "redes", "firewall", "virtualizacao", "windows_server", "office365", "hardware", "monitoramento", "datadog", "seguranca"],
  "Suporte e Atendimento": ["suporte", "chamados", "sla", "troubleshooting", "escalonamento", "acesso_remoto", "usuarios", "atendimento", "cliente", "whatsapp", "vendas", "implantacao", "onboarding", "treinamento", "zendesk", "servicenow", "crm", "crm_outros", "itil"],
  "Métodos e Gestão": ["agil", "kanban", "documentacao", "processos", "automacao", "priorizacao", "stakeholders", "comunicacao", "lean", "bpmn", "jira", "levantamento", "ux_ui"],
};
const grupoDe = (id) => Object.entries(GRUPOS).find(([, ids]) => ids.includes(id))?.[0] || "Outras";
const slugId = (s) => "p_" + normalizar(s).replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 30);
const escapar = (s) => normalizar(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function competencias(linhas, extrasTexto) {
  const itens = [...new Set([...linhas, ...extrasTexto].map((l) => l.replace(/^[^:]{2,30}:\s*/, "")).flatMap((l) => l.split(/[,;•|·]|\s{2,}/)).map((s) => s.trim()).filter((s) => s.length >= 2 && s.length <= 45))];
  const grupos = {}, termos = {};
  for (const it of itens) {
    const achados = Object.keys(contarTermos(normalizar(it)));
    // prefere o termo cujo nome aparece no item ("React.js" → React, não JavaScript)
    let tag = achados.find((id) => normalizar(it).includes(normalizar(DICIONARIO[id]?.[0] || id).split(/[ /]/)[0])) || achados[0];
    if (!tag) { tag = slugId(it); termos[tag] = [it, [escapar(it)]]; }
    (grupos[grupoDe(tag)] ??= []).push([it, tag]);
  }
  return { competencias: Object.entries(grupos).map(([grupo, itens]) => ({ grupo, itens })), termos };
}

// ---------- 6. montar o perfil ----------
export function lerCurriculo(texto) {
  // PDF do LinkedIn: o bloco "Nome / Título / Cidade, Estado, País" fica no meio, depois da barra lateral.
  let nomeLinkedin = "", localLinkedin = "", headline = "";
  const ls = texto.split(/\r?\n/);
  const RE_NOME = /^[A-ZÀ-Ý][A-Za-zÀ-ÿ'´]+(\s+[A-Za-zÀ-ÿ'´]+){1,5}$/;
  for (let i = 2; i < ls.length; i++) {
    if (/,.*,\s*(brasil|brazil)$/i.test(ls[i].trim()) && RE_NOME.test(ls[i - 2].trim())) {
      [nomeLinkedin, headline, localLinkedin] = [ls[i - 2].trim(), ls[i - 1].trim(), ls[i].trim()];
      ls.splice(i - 2, 3);
      break;
    }
  }
  texto = ls.join("\n");
  const s = secoes(texto);
  const tudo = texto;
  const email = tudo.match(/[\w.+-]+@[\w-]+\.[\w.]+/)?.[0] || "";
  const tel = tudo.match(/(?:\+?55\s*)?\(?\d{2}\)?\s*9?\s?\d{4}[-\s]?\d{4}/)?.[0]?.trim() || "";
  const linkedin = tudo.match(/linkedin\.com\/in\/[\w-]+/i)?.[0] || "";
  const topo = [...(s.topo || []), ...(s.contato || [])];
  const nome = nomeLinkedin || topo.find((l) => RE_NOME.test(l) && !tituloSecao(l) && !/@|\d/.test(l) && !CARGO.test(normalizar(l))) || "";
  const local = localLinkedin || topo.flatMap((l) => l.split("|").map((x) => x.trim())).find((l) => ehLocal(l) && !/@|\d/.test(l)) || "";
  const UF = { "sao paulo": "SP", "rio de janeiro": "RJ", "minas gerais": "MG", parana: "PR", "santa catarina": "SC", "rio grande do sul": "RS", bahia: "BA",
    pernambuco: "PE", ceara: "CE", goias: "GO", "distrito federal": "DF", "espirito santo": "ES", para: "PA", amazonas: "AM" };
  const localCurto = (() => { const p = local.split(",").map((x) => x.trim()); return p.length >= 2 ? `${p[0]}, ${UF[normalizar(p[1])] || p[1]}` : local; })();

  const exps = experiencias(s.experiencia || []);
  const extrasCompetencia = [];
  const { competencias: comps, termos } = competencias(s.competencias || [], extrasCompetencia);
  const avisos = [];
  if (!nome) avisos.push("Não encontrei o nome: preencha o campo \"nome\".");
  if (!exps.length) avisos.push("Não encontrei experiências com datas. Confira a seção \"experiencias\".");
  exps.forEach((e) => { if (!e.itens.length) avisos.push(`"${e.cargo}" ficou sem tópicos: acrescente o que você fazia (um tópico por linha).`); });
  if (!comps.length) avisos.push("Não encontrei a seção de competências/habilidades.");
  if (!tel) avisos.push("Não encontrei telefone: complete o campo \"contato\".");

  return {
    perfil: {
      nome: nome.toUpperCase(),
      contato: [localCurto, tel, email, linkedin].filter(Boolean).join(" | "),
      local: localCurto,
      resumo_geral: (s.resumo || []).join(" "),
      titulo_linkedin: headline,
      resumos: {}, titulos: {},
      conhecimentos_extras: [],
      termos_personalizados: termos,
      competencias: comps,
      experiencias: exps,
      formacao: formacao(s.formacao || []),
      certificacoes: (s.certificacoes || []).filter((l) => !/^(emitid|issued|credencial|credential|n[ºo°]|codigo|código|expira)/i.test(l) && l.length > 3).slice(0, 12).map((texto) => ({ texto, tags: [] })),
      idiomas: (s.idiomas || []).slice(0, 5),
    },
    avisos,
    secoesEncontradas: Object.keys(s).filter((k) => k !== "topo" && s[k].length),
  };
}
