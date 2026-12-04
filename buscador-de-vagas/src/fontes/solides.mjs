// Sólides Vagas: API pública do portal (a descrição já vem na lista).
import { baixar, pausa, dataISO, diasDesde } from "./http.mjs";
import { htmlParaTexto, limpar } from "../texto.mjs";

export async function buscar(termo, { paginas = 2, uf = "SP", dias = 7 } = {}) {
  const vagas = [];
  for (let p = 1; p <= paginas; p++) {
    const q = new URLSearchParams({ page: String(p), take: "20", title: termo, locations: "" });
    const j = await baixar(`https://vagas.solides.com.br/api/vacancies?${q}`, { json: true });
    for (const v of j.data || []) {
      if (diasDesde(dataISO(v.createdAt || v.date || "")) > dias) continue;
      const remoto = v.homeOffice || /remoto/i.test(v.jobType || "");
      if (uf && !remoto && v.state?.code && v.state.code !== uf) continue;
      const link = (v.redirectLink || "").replace(/^https:\/\/([^./]+)\.\//, "https://$1.vagas.solides.com.br/");
      vagas.push({
        fonte: "Sólides", idFonte: String(v.id),
        titulo: limpar(v.title), empresa: limpar(v.companyName || ""),
        local: remoto ? "Remoto" : [v.city?.name, v.state?.code].filter(Boolean).join(" - "),
        data: dataISO(v.createdAt || v.date || ""), link,
        descricao: htmlParaTexto(v.description || ""),
      });
    }
    if (p >= (j.totalPages || 1)) break;
    await pausa(800);
  }
  return vagas;
}
