// Áreas de atuação. Cada uma define:
//  - termos: o que é pesquisado nos sites de vagas;
//  - chaves: ids do dicionário que indicam que uma vaga é dessa área (para escolher título e resumo);
//  - titulo: título padrão do currículo quando a vaga não tem um cargo claro;
//  - noTitulo: palavras que, no título da vaga, indicam a área (valem mais que a descrição).
// Áreas novas podem ser criadas pela tela (Buscar vagas → Nova área) e ficam em dados/config.json.
export const AREAS_PADRAO = {
  suporte: { nome: "Suporte técnico / Service Desk", noTitulo: ["suporte","service desk","help desk","n1","n2"], titulo: "Analista de Suporte Técnico",
    termos: ["analista de suporte", "suporte técnico", "service desk", "help desk"],
    chaves: ["suporte", "chamados", "troubleshooting", "sla", "escalonamento", "acesso_remoto", "usuarios", "hardware"] },
  backend: { nome: "Desenvolvedor Back-end", noTitulo: ["back-end","backend","back end"], titulo: "Desenvolvedor Back-end",
    termos: ["desenvolvedor back-end", "desenvolvedor backend júnior", "desenvolvedor node", "desenvolvedor .net", "desenvolvedor java", "desenvolvedor python"],
    chaves: ["api", "node", "csharp", "dotnet", "java", "python", "spring", "django", "express", "sql", "banco_dados", "nosql", "microsservicos", "docker"] },
  frontend: { nome: "Desenvolvedor Front-end", noTitulo: ["front-end","frontend","front end"], titulo: "Desenvolvedor Front-end",
    termos: ["desenvolvedor front-end", "desenvolvedor frontend júnior", "desenvolvedor react", "desenvolvedor angular"],
    chaves: ["html_css", "javascript", "typescript", "react", "angular", "vue", "nextjs", "tailwind", "ux_ui", "acessibilidade"] },
  fullstack: { nome: "Desenvolvedor Full Stack", noTitulo: ["full stack","fullstack","full-stack"], titulo: "Desenvolvedor Full Stack",
    termos: ["desenvolvedor full stack", "desenvolvedor fullstack júnior"],
    chaves: ["javascript", "typescript", "react", "node", "api", "sql", "html_css", "docker", "git"] },
  mobile: { nome: "Desenvolvedor Mobile", noTitulo: ["mobile","android","ios","flutter","react native"], titulo: "Desenvolvedor Mobile",
    termos: ["desenvolvedor mobile", "desenvolvedor flutter", "desenvolvedor android", "desenvolvedor react native"],
    chaves: ["mobile", "flutter", "react", "typescript", "api"] },
  dados: { nome: "Dados / BI", noTitulo: ["dados","data","bi","analytics"], titulo: "Analista de Dados",
    termos: ["analista de dados", "analista de bi", "engenheiro de dados júnior", "cientista de dados júnior"],
    chaves: ["dados", "sql", "python", "power_bi", "tableau", "excel_avancado", "pandas", "etl", "estatistica", "machine_learning", "relatorios"] },
  qa: { nome: "QA / Testes", noTitulo: ["qa","testes","teste","quality"], titulo: "Analista de Testes (QA)",
    termos: ["analista de testes", "analista qa", "qa júnior", "testes automatizados"],
    chaves: ["testes", "testes_unit", "api", "postman", "ci_cd", "agil"] },
  devops: { nome: "Infraestrutura / DevOps / Cloud", noTitulo: ["devops","infraestrutura","cloud","sre","infra"], titulo: "Analista de Infraestrutura / DevOps",
    termos: ["analista de infraestrutura", "devops júnior", "analista cloud", "sre júnior"],
    chaves: ["cloud", "aws", "azure", "linux", "docker", "kubernetes", "ci_cd", "terraform", "redes", "firewall", "virtualizacao", "monitoramento"] },
  implantacao: { nome: "Implantação / Customer Success", noTitulo: ["implantacao","onboarding","customer success"], titulo: "Analista de Implantação",
    termos: ["analista de implantação", "analista de implantação de sistemas", "customer success", "analista de onboarding"],
    chaves: ["implantacao", "onboarding", "integracoes", "levantamento", "treinamento", "configuracao"] },
  cx: { nome: "Atendimento / CX", noTitulo: ["atendimento","cx","sac","customer experience","relacionamento"], titulo: "Atendimento ao Cliente (CX)",
    termos: ["atendimento ao cliente", "analista de cx", "customer experience", "sac"],
    chaves: ["atendimento", "cliente", "vendas", "whatsapp", "telefone", "chat", "metas"] },
  processos: { nome: "Processos / Operações", noTitulo: ["processos","operacoes","melhoria continua"], titulo: "Analista de Processos Júnior",
    termos: ["analista de processos", "analista de operações", "melhoria contínua"],
    chaves: ["processos", "dados", "relatorios", "bpmn", "lean", "automacao", "power_bi", "excel_avancado"] },
};

// Junta as áreas padrão com as criadas pela pessoa (config.areas).
export const todasAreas = (config = {}) => ({ ...AREAS_PADRAO, ...(config.areas || {}) });
