// Algoritmo (sem IA) que lê a vaga e monta o currículo a partir do perfil base.
import { normalizar } from "./texto.mjs";
import { contarTermos, peso, rotulo } from "./dicionario.mjs";
import { AREAS_PADRAO } from "./areas.mjs";

const TOTAL_TOPICOS = 11;     // tópicos de experiência que cabem em 1 página
const MIN_POR_EXP = [2, 2, 1]; // mínimo por experiência (na ordem do perfil)

// Tags de um item = as escritas no perfil + as que o dicionário encontra no próprio texto.
// Assim um perfil importado (sem tags) já funciona, e "arquitetura limpa" vira Clean Code sozinho.
const tagsDe = (item) => [...new Set([...(item.tags || []), ...Object.keys(contarTermos(normalizar(item.texto || item.curso + " " + (item.detalhe || ""))))])];
const tagsCompetencia = ([txt, tag]) => [...new Set([tag, ...Object.keys(contarTermos(normalizar(txt)))].filter(Boolean))];

// Todas as competências que a pessoa tem.
export function conhecimentos(perfil) {
  const s = new Set(perfil.conhecimentos_extras || []);
  perfil.competencias.forEach((g) => g.itens.forEach((it) => tagsCompetencia(it).forEach((t) => s.add(t))));
  perfil.experiencias.forEach((e) => e.itens.forEach((i) => tagsDe(i).forEach((t) => s.add(t))));
  perfil.certificacoes.forEach((c) => tagsDe(c).forEach((t) => s.add(t)));
  perfil.formacao.forEach((f) => tagsDe(f).forEach((t) => s.add(t)));
  return s;
}

export function analisarVaga(vaga, perfil, areas = AREAS_PADRAO) {
  const titulo = normalizar(vaga.titulo || "");
  const desc = normalizar(vaga.descricao || "");
  const noTitulo = contarTermos(titulo);
  const noTexto = contarTermos(desc);
  const iReq = desc.search(/requisitos|qualificac|o que (buscamos|voce precisa|esperamos)|pre-requisitos/);
  const naParteRequisitos = iReq >= 0 ? contarTermos(desc.slice(iReq)) : {};

  const relev = {};
  for (const id of new Set([...Object.keys(noTitulo), ...Object.keys(noTexto)])) {
    relev[id] = peso(id) * (Math.min(noTexto[id] || 0, 3) + 3 * (noTitulo[id] ? 1 : 0) + (naParteRequisitos[id] ? 1 : 0));
  }

  const tem = conhecimentos(perfil);
  const ordenar = (ids) => ids.sort((a, b) => relev[b] - relev[a]);
  const encontrados = ordenar(Object.keys(relev).filter((id) => tem.has(id)));
  const faltando = ordenar(Object.keys(relev).filter((id) => !tem.has(id)));
  const total = Object.values(relev).reduce((a, b) => a + b, 0);
  const obtido = encontrados.reduce((a, id) => a + relev[id], 0);

  // Área da vaga: palavras-chave da área + bônus forte se o título traz uma palavra da área ("front-end", "suporte"…).
  const noTituloVaga = (t) => {
    const w = normalizar(t).replace(/ junior$/, "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(titulo);
  };
  const pontosArea = Object.fromEntries(Object.entries(areas).map(([a, def]) => [a,
    (def.chaves || []).reduce((s, id) => s + (relev[id] || 0), 0) +
    8 * (def.noTitulo || def.termos || []).some(noTituloVaga)]));
  const area = Object.entries(pontosArea).sort((a, b) => b[1] - a[1])[0];

  // Penalidades: nível acima de júnior e superior completo obrigatório derrubam a nota.
  const al = alertas(vaga, perfil);
  let fator = 1;
  if (al.some((a) => a.startsWith("Cargo acima"))) fator *= 0.6;
  if (al.some((a) => a.startsWith("Pede ensino superior"))) fator *= 0.85;
  if (al.some((a) => /anos de experi/.test(a))) fator *= 0.85;

  return {
    relev,
    area: area && area[1] > 0 ? area[0] : Object.keys(areas)[0],
    aderencia: total ? Math.round((100 * obtido * fator) / total) : 0,
    encontrados: encontrados.map((id) => ({ id, rotulo: rotulo(id) })),
    faltando: faltando.map((id) => ({ id, rotulo: rotulo(id) })),
    alertas: al,
  };
}

function alertas(vaga, perfil = {}) {
  const t = normalizar(`${vaga.titulo} ${vaga.descricao}`);
  const tit = normalizar(vaga.titulo || "");
  const a = [];
  if (/senior|\bsr\b|pleno|\bpl\b|especialista|coordenador|gerente|lider|\bstaff\b|principal|\blead\b|\bhead\b/.test(tit)) a.push("Cargo acima de júnior: confira se vale a candidatura.");
  if (/superior completo|ensino superior completo|formacao superior completa|graduacao completa/.test(t) && !/(cursando|em andamento)/.test(t))
    if ((perfil.formacao || []).some((f) => /prevista|cursando|em andamento|incomplet/i.test(f.detalhe || "")))
      a.push("Pede ensino superior completo (sua formação ainda está em andamento).");
  const anos = [...t.matchAll(/(\d+)\s*(\+\s*)?anos? de experiencia/g)].map((m) => +m[1]).filter((n) => n >= 3);
  if (anos.length) a.push(`Pede ${Math.max(...anos)}+ anos de experiência.`);
  if (/\bcnh\b/.test(t)) a.push("Pede CNH.");
  if (/estagi/.test(tit)) a.push("É vaga de estágio.");
  // Compara com a cidade/UF do perfil ("São Paulo, SP").
  const local = normalizar(vaga.local || "");
  const [cidade, uf] = normalizar(perfil.local || "").split(",").map((s) => s.trim());
  const perto = (cidade && local.includes(cidade)) || (uf && new RegExp(`\\b${uf}\\b`).test(local)) || /remot|home office|brasil/.test(local);
  if (local && cidade && !perto && !/100% remot|totalmente remot/.test(t))
    a.push(`Local: ${vaga.local} — verifique se é presencial/híbrido.`);
  return a;
}

// Resumo para perfis sem resumo escrito por área: usa o "Sobre" do perfil importado ou monta um a partir das experiências.
function resumoGeral(perfil, area) {
  if (perfil.resumo_geral) {
    const frases = perfil.resumo_geral.replace(/\s+/g, " ").match(/[^.!?]+[.!?]+/g) || [perfil.resumo_geral];
    let r = "";
    for (const f of frases) { if ((r + f).length > 380) break; r += f; }
    if (r.trim().length > 60) return r.trim();
  }
  const exp = (perfil.experiencias || []).slice(0, 2).map((e) => `${e.cargo} na ${e.empresa}`);
  const form = perfil.formacao?.[0]?.curso;
  const areaNome = (area?.nome || "tecnologia").split(" /")[0].toLowerCase();
  return [`${area?.titulo || "Profissional de " + areaNome}${exp.length ? ` com experiência como ${exp.join(" e como ")}` : ""}.`, form ? `Formação em ${form}.` : ""].join(" ").trim();
}

function limparCargo(titulo = "") {
  let c = titulo.split(/\s[-–|]\s|\s\/\s/)[0].replace(/\([^)]*\)/g, " ");
  c = c.replace(/\b(s[eê]nior|sr\.?|pleno|pl|vaga|pcd|urgente|home office|remoto|h[ií]brido|presencial)\b/gi, " ");
  c = c.replace(/\s+/g, " ").trim();
  if (c === c.toUpperCase()) c = c.toLowerCase().replace(/(^|\s)\S/g, (m) => m.toUpperCase());
  return c.length >= 4 ? c : "";
}

export function montarCurriculo(vaga, perfil, areas = AREAS_PADRAO) {
  const an = analisarVaga(vaga, perfil, areas);
  const r = an.relev;
  const pontuar = (tags) => tags.reduce((s, t) => s + (r[t] || 0), 0);

  // Rótulos curtos das competências do perfil (ex.: "sql" → "SQL").
  const rotuloPerfil = {};
  perfil.competencias.forEach((g) => g.itens.forEach((it) => tagsCompetencia(it).forEach((t) => (rotuloPerfil[t] ??= it[0]))));
  const nome = (id) => rotuloPerfil[id] || rotulo(id);

  // Título: espelha o cargo da vaga + até 3 palavras-chave que você tem.
  const cargo = limparCargo(vaga.titulo) || perfil.titulos?.[an.area] || areas[an.area]?.titulo || "";
  const chaves = an.encontrados.filter((e) => peso(e.id) >= 1).map((e) => nome(e.id)).filter((n) => !normalizar(cargo).includes(normalizar(n)));
  const titulo = [cargo, ...[...new Set(chaves)].slice(0, 3)].join(" | ");

  // Resumo base da área + frase com as palavras-chave mais relevantes.
  let resumo = perfil.resumos?.[an.area] || resumoGeral(perfil, areas[an.area]);
  // "Análise de dados" → "análise de dados"; nomes de uma palavra (React.js, Git, SQL) ficam como estão
  const minuscula = (n) => (/^[A-ZÀ-Ú][a-zà-ú]+ [a-zà-ú]/.test(n) ? n[0].toLowerCase() + n.slice(1) : n);
  const extras = [...new Set(an.encontrados.map((e) => minuscula(nome(e.id))))].filter((n) => !normalizar(resumo).includes(normalizar(n))).slice(0, 3);
  if (extras.length) resumo += ` Conhecimentos em ${extras.length > 1 ? extras.slice(0, -1).join(", ") + " e " + extras.at(-1) : extras[0]}.`;

  // Competências: grupos e itens ordenados pela relevância na vaga.
  const grupos = perfil.competencias.map((g, gi) => {
    const itens = g.itens.map((it, i) => ({ txt: it[0], s: Math.max(0, ...tagsCompetencia(it).map((t) => r[t] || 0)) - i * 0.001 })).sort((a, b) => b.s - a.s);
    const escolhidos = itens.filter((i, k) => i.s > 0 || k < 4).slice(0, 7);
    return { grupo: g.grupo, s: itens.reduce((a, i) => a + Math.max(i.s, 0), 0) - gi * 0.01, itens: escolhidos.map((i) => i.txt) };
  }).sort((a, b) => b.s - a.s).slice(0, 4);

  // Experiências: escolhe os tópicos mais aderentes, respeitando a ordem original.
  const pool = perfil.experiencias.map((e, ei) =>
    e.itens.map((it, i) => ({ ei, i, texto: it.texto, s: pontuar(tagsDe(it)) - i * 0.01, destaque: !!it.destaque })));
  const escolhidos = perfil.experiencias.map(() => new Set());
  pool.forEach((itens, ei) => {
    itens.filter((x) => x.destaque).forEach((x) => escolhidos[ei].add(x.i));
    [...itens].filter((x) => !x.destaque).sort((a, b) => b.s - a.s).slice(0, MIN_POR_EXP[ei] ?? 1).forEach((x) => escolhidos[ei].add(x.i));
  });
  let usados = escolhidos.reduce((a, s) => a + s.size, 0);
  const restantes = pool.flat().filter((x) => !escolhidos[x.ei].has(x.i)).sort((a, b) => b.s - a.s);
  for (const x of restantes) {
    if (usados >= TOTAL_TOPICOS) break;
    if (escolhidos[x.ei].size >= (perfil.experiencias[x.ei].max || 5)) continue;
    if (x.s <= 0 && usados >= TOTAL_TOPICOS - 2) break;
    escolhidos[x.ei].add(x.i); usados++;
  }
  const formacao = perfil.formacao.filter((f) => f.fixo || pontuar(tagsDe(f)) > 0).map((f) => [f.curso, f.detalhe]);
  const certs = perfil.certificacoes.map((c, i) => ({ t: c.texto, s: pontuar(tagsDe(c)) - i * 0.01 })).sort((a, b) => b.s - a.s);
  const certificacoes = certs.filter((c, k) => c.s > 0 || k < 2).slice(0, 3).map((c) => c.t);

  const montar = () => ({
    nome: perfil.nome, titulo, contato: perfil.contato, resumo,
    competencias: grupos.map((g) => [g.grupo, g.itens.join(", ")]),
    experiencias: perfil.experiencias.map((e, ei) => ({
      cargo: e.cargo, empresa: e.empresa, periodo: e.periodo,
      itens: e.itens.filter((_, i) => escolhidos[ei].has(i)).map((it) => it.texto),
    })),
    formacao, certificacoes, idiomas: perfil.idiomas,
  });

  // Cobertura ATS: toda palavra-chave da vaga que você TEM precisa aparecer escrita no currículo.
  // Ordem de preferência: competências → tópico de experiência → certificação.
  for (const { id } of an.encontrados) {
    if (termosNoCurriculo(montar())[id]) continue;
    const g = perfil.competencias.find((gr) => gr.itens.some((it) => tagsCompetencia(it).includes(id)));
    if (g) {
      const [txt] = g.itens.find((it) => tagsCompetencia(it).includes(id));
      let linha = grupos.find((x) => x.grupo === g.grupo);
      if (!linha && grupos.length < 5) grupos.push((linha = { grupo: g.grupo, itens: [] }));
      if (linha && linha.itens.length < 9) { linha.itens.push(txt); continue; }
    }
    const cand = pool.flat().filter((x) => !escolhidos[x.ei].has(x.i) && tagsDe(perfil.experiencias[x.ei].itens[x.i]).includes(id)).sort((a, b) => b.s - a.s)[0];
    if (cand) {
      const set = escolhidos[cand.ei];
      if (set.size >= (perfil.experiencias[cand.ei].max || 5)) {
        // troca o tópico menos aderente daquela experiência
        const pior = pool[cand.ei].filter((x) => set.has(x.i) && !x.destaque).sort((a, b) => a.s - b.s)[0];
        if (pior) set.delete(pior.i);
      }
      set.add(cand.i);
      continue;
    }
    const cert = perfil.certificacoes.find((c) => tagsDe(c).includes(id) && !certificacoes.includes(c.texto));
    if (cert && certificacoes.length < 4) certificacoes.push(cert.texto);
  }

  const cv = montar();
  return { ...cv, analise: { ...analiseResumo(an), ...pontuarATS(cv, an) } };
}

const analiseResumo = (an) => ({ area: an.area, aderencia: an.aderencia, encontrados: an.encontrados, faltando: an.faltando, alertas: an.alertas, relev: an.relev });

// Texto corrido do currículo (o que o ATS lê).
export const textoDoCurriculo = (c) => [
  c.titulo, c.resumo, ...c.competencias.flat(), ...c.experiencias.flatMap((e) => [e.cargo, e.empresa, ...e.itens]),
  ...c.formacao.flat(), ...c.certificacoes, ...c.idiomas,
].join("\n");
const termosNoCurriculo = (c) => contarTermos(normalizar(textoDoCurriculo(c)));

// Nota ATS do currículo: mesma base (termos e pesos) da aderência da vaga.
// ats = peso das palavras-chave da vaga que aparecem no currículo ÷ peso de todas as palavras-chave da vaga.
// atsMax = o máximo possível com o seu perfil (todas as que você tem).
export function pontuarATS(cv, an) {
  const r = an.relev;
  const total = Object.values(r).reduce((a, b) => a + b, 0) || 1;
  const presentes = termosNoCurriculo(cv);
  const cobertos = Object.keys(r).filter((id) => presentes[id]);
  const naoCobertos = an.encontrados.filter((e) => !presentes[e.id]);
  const ats = Math.round((100 * cobertos.reduce((a, id) => a + r[id], 0)) / total);
  const possivel = new Set([...an.encontrados.map((e) => e.id), ...cobertos]);
  return {
    ats,
    atsMax: Math.round((100 * [...possivel].reduce((a, id) => a + r[id], 0)) / total),
    naoCobertos,
  };
}

// Áreas do perfil: quais áreas combinam com o currículo da pessoa (para sugerir a busca e filtrar vagas).
// Pontua cada área pelas competências que a pessoa tem + bônus se um cargo/título dela é da área.
export function areasDoPerfil(perfil, areas = AREAS_PADRAO) {
  const tem = conhecimentos(perfil);
  const cargos = normalizar([perfil.titulo_linkedin, ...(perfil.experiencias || []).map((e) => e.cargo)].join(" | "));
  const pontos = Object.entries(areas).map(([id, def]) => {
    const chaves = def.chaves || [];
    const cobertura = chaves.length ? chaves.filter((c) => tem.has(c)).length / chaves.length : 0;
    const peloCargo = (def.noTitulo || []).some((t) => new RegExp(`(^|[^a-z])${normalizar(t).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`).test(cargos));
    return { id, nome: def.nome, cobertura, peloCargo, pontos: Math.round(100 * cobertura) + (peloCargo ? 50 : 0) };
  }).sort((a, b) => b.pontos - a.pontos);
  // se algum cargo da pessoa já indica a área, as outras precisam de cobertura alta (evita "QA" para quem é front-end)
  const minimo = pontos.some((p) => p.peloCargo) ? 0.8 : 0.6;
  const escolhidas = pontos.filter((p) => p.peloCargo || p.cobertura >= minimo).slice(0, 3);
  return (escolhidas.length ? escolhidas : pontos.slice(0, 1)).map(({ id, nome, pontos: p }) => ({ id, nome, pontos: p }));
}

// Banco completo de tópicos com a pontuação para a vaga (usado na tela para incluir/remover).
export function bancoDeTopicos(vaga, perfil, areas = AREAS_PADRAO) {
  const { relev: r } = analisarVaga(vaga, perfil, areas);
  const pontuar = (tags) => Math.round(tags.reduce((s, t) => s + (r[t] || 0), 0) * 10) / 10;
  return {
    experiencias: perfil.experiencias.map((e) => ({ empresa: e.empresa, itens: e.itens.map((i) => ({ texto: i.texto, pontos: pontuar(tagsDe(i)) })) })),
    certificacoes: perfil.certificacoes.map((c) => ({ texto: c.texto, pontos: pontuar(tagsDe(c)) })),
  };
}
