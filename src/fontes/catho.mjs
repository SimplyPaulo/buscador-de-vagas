// Catho: lista pública de vagas; a descrição vem do JSON-LD da página da vaga.
import { baixar, pausa, slug, dataISO, diasDesde } from "./http.mjs";
import { htmlParaTexto, limpar, decodificar } from "../texto.mjs";

export async function buscar(termo, { cidadeUf = "sao-paulo-sp", paginas = 2, dias = 7 } = {}) {
  const vagas = [];
  for (let p = 1; p <= paginas; p++) {
    // order=dataAtualizacao = mais recentes primeiro
    const url = `https://www.catho.com.br/vagas/${slug(termo)}/${cidadeUf ? cidadeUf + "/" : ""}?order=dataAtualizacao${p > 1 ? `&page=${p}` : ""}`;
    const html = await baixar(url);
    const itens = html.split("<li data-offer-item=").slice(1);
    if (!itens.length) break;
    for (const it of itens) {
      const id = it.match(/^"(\d+)"/)?.[1];
      const a = it.match(/<h2 class="title_offer">\s*<a href="([^"]+)" title="([^"]+)"/);
      if (!id || !a) continue;
      vagas.push({
        fonte: "Catho", idFonte: id,
        titulo: decodificar(a[2]),
        empresa: limpar(it.match(/<span class="text-12[^"]*">([\s\S]*?)<\/span>/)?.[1] || ""),
        local: limpar(it.match(/vaga<\/strong>\s*-\s*([^<]+)/)?.[1] || ""),
        data: dataISO(limpar(it.match(/Publicada (em [\d/]+|hoje|ontem)/)?.[1] || "")),
        link: `https://www.catho.com.br${a[1]}`,
        descricao: "",
      });
    }
    // como a lista vem da mais nova para a mais antiga, para quando a página já só tem vagas velhas
    if (vagas.length && diasDesde(vagas.at(-1).data) > dias) break;
    await pausa(1200);
  }
  return vagas.filter((v) => diasDesde(v.data) <= dias);
}

export async function detalhar(vaga) {
  const html = await baixar(vaga.link);
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)) {
    try {
      const j = JSON.parse(m[1]);
      const job = [j, ...(j["@graph"] || [])].find((x) => x["@type"] === "JobPosting");
      if (job?.description) return htmlParaTexto(job.description);
    } catch {}
  }
  return "";
}
