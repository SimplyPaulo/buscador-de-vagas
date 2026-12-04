// LinkedIn: páginas públicas de vagas (sem login). A descrição é buscada só quando você abre a vaga.
import { baixar, pausa, dataISO, diasDesde } from "./http.mjs";
import { htmlParaTexto, limpar } from "../texto.mjs";

const BASE = "https://br.linkedin.com/jobs-guest/jobs/api";

export async function buscar(termo, { local = "São Paulo, Brasil", paginas = 2, remoto = false, dias = 7 } = {}) {
  const vagas = [];
  for (let p = 0; p < paginas; p++) {
    // f_TPR = publicadas nos últimos N segundos; sortBy=DD = mais recentes primeiro
    const q = new URLSearchParams({ keywords: termo, location: local, f_TPR: `r${dias * 86400}`, sortBy: "DD", start: String(p * 10) });
    if (remoto) q.set("f_WT", "2");
    const html = await baixar(`${BASE}/seeMoreJobPostings/search?${q}`);
    const cards = html.split("<li").slice(1);
    if (!cards.length) break;
    for (const c of cards) {
      const id = c.match(/jobPosting:(\d+)/)?.[1];
      if (!id) continue;
      vagas.push({
        fonte: "LinkedIn", idFonte: id,
        titulo: limpar(c.match(/base-search-card__title[^>]*>([\s\S]*?)<\/h3>/)?.[1] || ""),
        empresa: limpar(c.match(/base-search-card__subtitle[^>]*>([\s\S]*?)<\/h4>/)?.[1] || ""),
        local: limpar(c.match(/job-search-card__location[^>]*>([\s\S]*?)<\/span>/)?.[1] || ""),
        data: dataISO(c.match(/datetime="([^"]+)"/)?.[1] || ""),
        link: `https://www.linkedin.com/jobs/view/${id}/`,
        descricao: "",
      });
    }
    await pausa(1500);
  }
  return vagas.filter((v) => diasDesde(v.data) <= dias);
}

export async function detalhar(vaga) {
  const html = await baixar(`${BASE}/jobPosting/${vaga.idFonte}`, { tentativas: 3 });
  const corpo = html.match(/show-more-less-html__markup[^>]*>([\s\S]*?)<\/div>/)?.[1] || "";
  const criterios = [...html.matchAll(/description__job-criteria-text[^>]*>([\s\S]*?)</g)].map((m) => limpar(m[1])).filter(Boolean);
  return htmlParaTexto(corpo) + (criterios.length ? `\n\nCritérios: ${criterios.join(" · ")}` : "");
}
