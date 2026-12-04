# Buscador de Vagas + Currículo ATS

Programa **gratuito, de código aberto e sem IA** que roda no seu computador:

- **busca vagas recentes** no LinkedIn, Catho, Sólides e APInfo, pela área que você escolher (suporte, back-end, front-end, full stack, mobile, dados, QA, DevOps, implantação, CX, processos… ou uma área que você criar);
- mede a **aderência** de cada vaga ao seu perfil e mostra o que você tem e o que falta;
- **monta um currículo de 1 página no padrão ATS** para cada vaga, só com informações verdadeiras do seu perfil, e mostra a **nota ATS** do currículo;
- deixa você **editar o currículo na tela** e exporta **DOCX e PDF**;
- **lê o seu currículo** (PDF/DOCX) **ou o PDF do seu LinkedIn** e monta o seu perfil sozinho.

Seus dados ficam só no seu computador (pasta `dados/`). Nada é enviado para servidor nenhum além das buscas nos sites de vagas.

## Instalação (5 minutos)

1. Instale o **Node.js LTS**: https://nodejs.org (próximo, próximo, concluir).
2. Baixe o projeto: aqui no GitHub, botão verde **Code → Download ZIP** (ou `git clone https://github.com/SimplyPaulo/buscador-de-vagas.git`) e descompacte numa pasta do seu computador (ex.: Documentos).
3. Abra:
   - **Windows:** dois cliques em **`Iniciar.bat`**;
   - **macOS/Linux:** no terminal, `sh iniciar.sh`.
4. O navegador abre em http://localhost:3210. Deixe a janela preta aberta enquanto usa.

## Primeiro uso: seu perfil

Na primeira vez, a tela **Seu perfil** abre sozinha:

- **Opção A — LinkedIn (recomendado):** abra o seu perfil no LinkedIn → **Mais** → **Salvar em PDF** → envie esse PDF no campo "Arquivo do currículo".
- **Opção B — Currículo:** envie seu currículo em PDF (com texto, não escaneado) ou DOCX.

Confira o que foi lido (nome, telefone, tópicos de cada experiência), corrija se precisar e clique em **Salvar**. Quanto mais tópicos verdadeiros em cada experiência, melhor o programa escolhe o que mostrar em cada vaga.

> Por que não basta colar o link do LinkedIn? O LinkedIn bloqueia programas que tentam ler perfis. O PDF que ele mesmo gera tem tudo e é o caminho confiável.

## Buscando vagas

1. **Buscar vagas**: as **áreas já vêm marcadas a partir do seu perfil** (ex.: quem é dev front-end recebe "Desenvolvedor Front-end"). Ajuste se quiser, além da cidade e de **"Publicadas nos últimos (dias)"**. Com "Guardar só vagas das áreas marcadas" ligado, vagas de outras áreas (ex.: suporte) são descartadas, e a lista tem o filtro **"Só vagas das minhas áreas"**.
2. Não achou sua área? **+ Criar uma área nova** (ex.: "Desenvolvedor PHP", termos "desenvolvedor php, desenvolvedor laravel").
3. Clique numa vaga: aderência, alertas (sênior, superior completo, outra cidade, CNH…), palavras-chave em verde (você tem) e vermelho (falta), e o currículo pronto ao lado.
4. Edite clicando no texto; use o **Banco de tópicos** para trocar tópicos. A **nota ATS** atualiza na hora.
5. **Exportar DOCX + PDF**: salva em `curriculos-gerados/<Empresa - Cargo>/`. O PDF é gerado pelo Microsoft Word, quando instalado (Windows); sem Word, use **Imprimir → Salvar como PDF**.
6. Vaga de outro site (Gupy, Indeed, e-mail…)? **Colar vaga**.

## Como funciona (sem IA)

| Arquivo | O que faz |
|---|---|
| `src/dicionario.mjs` | ~120 competências com sinônimos ("chamado", "ticket", "incidente" → Gestão de chamados). Habilidades do seu perfil fora da lista viram termos próprios automaticamente. |
| `src/areas.mjs` | Áreas de busca: termos de pesquisa, palavras-chave da área e título padrão. |
| `src/montador.mjs` | Pontua a vaga (título e requisitos pesam mais), escolhe os tópicos do seu perfil que mais combinam (até 11, para caber em 1 página), garante que toda palavra-chave que você tem apareça escrita e calcula a nota ATS. |
| `src/leitor.mjs` | Lê PDF/DOCX/TXT e separa seções, datas, cargos, empresas e tópicos. |
| `src/fontes/` | Um arquivo por site de vagas. |

**Nota ATS** = peso das palavras-chave da vaga que aparecem no currículo ÷ peso de todas as palavras-chave da vaga. "Máximo com seu perfil" é o teto possível sem inventar nada.

## Limites honestos

- Os sites de vagas não têm API pública oficial: o programa lê as páginas públicas, devagar, como um navegador. Se um site mudar o layout, aquela fonte pode parar até alguém ajustar `src/fontes/`. "HTTP 429" no LinkedIn = espere alguns minutos.
- O leitor de currículo usa regras, não IA: sempre revise o perfil importado.
- A prévia na tela é aproximada; a contagem de páginas final é a do Word.
- Use com bom senso e respeite os termos de uso de cada site. Este projeto não é afiliado ao LinkedIn, Catho, Sólides ou APInfo.

## Contribuindo

Pull requests são bem-vindos — principalmente novas fontes de vagas, termos no dicionário e áreas. Licença MIT.
