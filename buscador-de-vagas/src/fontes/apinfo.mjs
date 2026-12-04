// APInfo: lista de vagas de TI (página em Latin-1, descrição completa na própria lista).
import { baixar, dataISO, diasDesde } from "./http.mjs";
import { htmlParaTexto, limpar } from "../texto.mjs";

export async function buscar(termo, { dias = 7 } = {}) {
  const url = `https://www.apinfo.com/apinfo/inc/list4.cfm?palavra=${encodeURIComponent(termo)}`;
  const html = (await baixar(url, { encoding: "latin1" })).replace(/<span class="highlight"><\/span>/g, "");
  return html.split('<div class="box-vagas linha pd">').slice(1).map((b) => {
    const info = limpar(b.match(/info-data">([\s\S]*?)<\/div>/)?.[1] || "");
    const partes = info.split(" - ");
    const codigo = b.match(/codvaga=(\d+)/)?.[1] || limpar(b.match(/C.digo[^<]*<\/strong>([^<]*)/)?.[1] || "");
    return {
      fonte: "APInfo", idFonte: codigo || info,
      titulo: limpar(b.match(/cargo m-tb">([\s\S]*?)<\/div>/)?.[1] || ""),
      empresa: limpar(b.match(/Empresa[^<]*<\/strong>([^<]*)/)?.[1] || ""),
      local: partes.slice(0, -1).join(" - "), data: dataISO(partes.at(-1) || ""),
      link: b.match(/href="(https:\/\/www\.apinfo\.com\/apinfo\/inc\/enviecv[^"]+)"/)?.[1] || url,
      descricao: htmlParaTexto(b.match(/<div class="texto">([\s\S]*?)<p>\s*<strong>Empresa/)?.[1] || ""),
    };
  }).filter((v) => v.titulo && diasDesde(v.data) <= dias);
}
