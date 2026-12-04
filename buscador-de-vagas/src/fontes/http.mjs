// Requisições educadas: cabeçalhos de navegador, pausa entre chamadas e uma nova tentativa em caso de 429.
const UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
export const pausa = (ms) => new Promise((r) => setTimeout(r, ms));

export async function baixar(url, { encoding = "utf-8", json = false, tentativas = 2 } = {}) {
  for (let t = 1; t <= tentativas; t++) {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "pt-BR,pt;q=0.9", Accept: json ? "application/json" : "text/html,*/*" },
      signal: AbortSignal.timeout(20000),
    });
    if (r.status === 429 && t < tentativas) { await pausa(4000 * t); continue; }
    if (!r.ok) throw new Error(`HTTP ${r.status} em ${new URL(url).host}`);
    const buf = new Uint8Array(await r.arrayBuffer());
    const txt = new TextDecoder(encoding).decode(buf);
    return json ? JSON.parse(txt) : txt;
  }
}

// Datas → "AAAA-MM-DD". Aceita ISO, "dd/mm", "dd/mm/aa", "dd/mm/aaaa", "hoje", "ontem", "há N dias".
export function dataISO(s = "", hoje = new Date()) {
  const fmt = (d) => d.toISOString().slice(0, 10);
  const t = String(s).trim().toLowerCase();
  if (/^\d{4}-\d{2}-\d{2}/.test(t)) return t.slice(0, 10);
  if (t.includes("hoje")) return fmt(hoje);
  if (t.includes("ontem")) return fmt(new Date(hoje - 864e5));
  const ha = t.match(/(\d+)\s*(dia|semana|mes)/);
  if (ha) return fmt(new Date(hoje - +ha[1] * { dia: 1, semana: 7, mes: 30 }[ha[2]] * 864e5));
  const m = t.match(/(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?/);
  if (!m) return "";
  let ano = m[3] ? (+m[3] < 100 ? 2000 + +m[3] : +m[3]) : hoje.getFullYear();
  if (!m[3] && +m[2] > hoje.getMonth() + 1) ano--; // "24/12" visto em janeiro = ano passado
  return `${ano}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}
export const diasDesde = (iso, hoje = new Date()) => (iso ? Math.floor((hoje - new Date(iso + "T12:00:00")) / 864e5) : Infinity);

export const slug =(s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
