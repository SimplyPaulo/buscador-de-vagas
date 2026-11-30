// Gera o DOCX no modelo ATS (1 coluna, sem tabelas) e, se o Word estiver instalado, o PDF.
import fs from "node:fs";
import path from "node:path";
import { execFile } from "node:child_process";
import { Document, Packer, Paragraph, TextRun, AlignmentType, BorderStyle } from "docx";

const FONTE = "Calibri";
const t = (text, o = {}) => new TextRun({ text, font: FONTE, size: 21, ...o });
const p = (runs, opts = {}) => new Paragraph({ spacing: { after: 60 }, ...opts, children: runs });
const titulo = (text) => new Paragraph({
  spacing: { before: 200, after: 80 },
  border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "000000", space: 2 } },
  children: [t(text, { bold: true, size: 23 })],
});
const topico = (text) => new Paragraph({ bullet: { level: 0 }, spacing: { after: 40 }, children: [t(text)] });

export async function gerarDocx(c, destino) {
  const filhos = [
    p([t(c.nome, { bold: true, size: 32 })], { alignment: AlignmentType.CENTER, spacing: { after: 40 } }),
    p([t(c.titulo, { size: 22 })], { alignment: AlignmentType.CENTER }),
    p([t(c.contato)], { alignment: AlignmentType.CENTER }),
    titulo("RESUMO PROFISSIONAL"), p([t(c.resumo)], { alignment: AlignmentType.JUSTIFIED }),
    titulo("COMPETÊNCIAS"), ...c.competencias.map(([k, v]) => p([t(k + ": ", { bold: true }), t(v)])),
    titulo("EXPERIÊNCIA PROFISSIONAL"),
    ...c.experiencias.filter((e) => e.itens.length).flatMap((e) => [
      p([t(e.cargo, { bold: true })], { spacing: { before: 120, after: 0 } }),
      p([t(`${e.empresa} | ${e.periodo}`, { italics: true })]),
      ...e.itens.map(topico),
    ]),
    titulo("FORMAÇÃO ACADÊMICA"), ...c.formacao.map(([k, v]) => p([t(k, { bold: true }), t(" — " + v)])),
  ];
  if (c.certificacoes.length) filhos.push(titulo("CERTIFICAÇÕES"), ...c.certificacoes.map(topico));
  filhos.push(titulo("IDIOMAS"), ...c.idiomas.map((i) => p([t(i)])));

  const doc = new Document({
    title: `Currículo - ${c.nome}`, creator: c.nome,
    styles: { default: { document: { run: { font: FONTE, size: 21 } } } },
    sections: [{ properties: { page: { margin: { top: 850, bottom: 850, left: 1000, right: 1000 } } }, children: filhos }],
  });
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  fs.writeFileSync(destino, await Packer.toBuffer(doc));
}

// Converte com o Word (PDF com texto selecionável, ideal para ATS) e devolve o número de páginas.
export function gerarPdfComWord(docx, pdf) {
  const ps = `
$ErrorActionPreference='Stop'
$w = New-Object -ComObject Word.Application; $w.Visible=$false; $w.DisplayAlerts=0
try { $d=$w.Documents.Open('${docx.replace(/'/g, "''")}', $false, $true); $n=$d.ComputeStatistics(2)
  $d.SaveAs2([string]'${pdf.replace(/'/g, "''")}', 17); $d.Close($false); Write-Output $n } finally { $w.Quit() }`;
  return new Promise((resolve) => {
    execFile("powershell", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-Command", ps], { timeout: 90000, windowsHide: true },
      (err, out) => resolve(err ? { ok: false, erro: "Word não disponível — use o botão Imprimir → Salvar como PDF." } : { ok: true, paginas: +String(out).trim() }));
  });
}
