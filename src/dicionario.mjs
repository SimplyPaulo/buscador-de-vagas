// Dicionário de competências: id → rótulo e padrões (texto já normalizado, sem acentos).
// Para ensinar um termo novo ao algoritmo, basta acrescentar aqui.
export const DICIONARIO = {
  suporte: ["Suporte técnico", ["suporte", "help ?desk", "service ?desk", "\\bn1\\b", "\\bn2\\b"]],
  chamados: ["Gestão de chamados", ["chamado", "ticket", "incidente", "solicitac"]],
  sla: ["SLA", ["\\bsla", "prazo de atendimento", "tempo de resposta"]],
  escalonamento: ["Escalonamento", ["escalon", "escalar", "segundo nivel", "nivel 2"]],
  troubleshooting: ["Troubleshooting", ["troubleshoot", "diagnost", "investiga", "causa raiz", "resolucao de problemas", "resolver problemas"]],
  acesso_remoto: ["Acesso remoto", ["acesso remoto", "teamviewer", "anydesk"]],
  usuarios: ["Gestão de usuários e acessos", ["senha", "login", "bloqueio", "permiss", "novos usuarios", "cadastro de usuario", "habilitacao de"]],
  implantacao: ["Implantação de sistemas", ["implanta", "go[- ]live", "deploy"]],
  onboarding: ["Onboarding de clientes", ["onboarding"]],
  integracoes: ["Integrações", ["integrac", "webhook"]],
  levantamento: ["Levantamento de requisitos", ["levantamento", "requisitos de negocio", "regras de negocio", "reunioes com o cliente"]],
  treinamento: ["Treinamento de usuários", ["treina", "orientar usuarios", "orienta os usuarios", "capacita"]],
  redes: ["Redes", ["\\bredes?\\b", "tcp", "\\bdns\\b", "\\bvpn\\b"]],
  infraestrutura: ["Infraestrutura", ["infraestrutura"]],
  atendimento: ["Atendimento ao cliente", ["atendimento", "atender"]],
  cliente: ["Foco no cliente", ["cliente", "\\bcx\\b", "experiencia do usuario", "customer"]],
  whatsapp: ["WhatsApp Business", ["whatsapp"]],
  email: ["E-mail", ["e-?mail"]],
  telefone: ["Telefone", ["telefon", "ligac", "\\bvoz\\b"]],
  chat: ["Chat", ["\\bchat"]],
  vendas: ["Vendas", ["venda", "comercial", "ofert", "upsell"]],
  pet: ["Segmento pet", ["\\bpets?\\b", "veterin", "tutor"]],
  saude: ["Setor de saúde", ["saude", "hospital", "clinica", "medic", "laudo"]],
  sql: ["SQL", ["\\bsql\\b", "consultas? (a|de|em) (banco|dados)", "queries"]],
  postgresql: ["PostgreSQL", ["postgre"]],
  banco_dados: ["Banco de dados", ["banco de dados", "bancos de dados", "database"]],
  excel: ["Excel", ["excel", "planilha"]],
  dados: ["Análise de dados", ["analise de dados", "\\bdados\\b", "\\bkpis?\\b", "indicador", "metric"]],
  relatorios: ["Relatórios", ["relatorio", "report", "dashboard"]],
  logs: ["Análise de logs", ["\\blogs?\\b"]],
  monitoramento: ["Monitoramento", ["monitora"]],
  csharp: ["C#", ["c#", "csharp"]],
  dotnet: [".NET", ["\\.net", "dotnet", "asp\\.net"]],
  node: ["Node.js", ["node\\.?js", "\\bnode\\b"]],
  javascript: ["JavaScript", ["javascript", "\\bjs\\b"]],
  python: ["Python", ["python"]],
  java: ["Java", ["\\bjava\\b"]],
  html_css: ["HTML e CSS", ["\\bhtml", "\\bcss"]],
  api: ["APIs REST", ["\\bapis?\\b", "rest(ful)?\\b", "http"]],
  postman: ["Postman", ["postman"]],
  git: ["Git", ["\\bgit\\b", "github", "gitlab"]],
  desenvolvimento: ["Desenvolvimento de software", ["desenvolv", "programac", "back-?end", "front-?end", "full ?stack"]],
  azure: ["Azure", ["\\bazure\\b"]],
  aws: ["AWS", ["\\baws\\b", "amazon web services"]],
  cloud: ["Cloud", ["cloud", "nuvem"]],
  azure_devops: ["Azure DevOps", ["azure devops", "devops"]],
  crm: ["CRM", ["\\bcrm\\b", "bitrix"]],
  servicenow: ["ServiceNow", ["servicenow"]],
  google: ["Google Workspace", ["google", "gmail", "sheets", "google docs"]],
  office: ["Pacote Office", ["pacote office", "\\bword\\b", "powerpoint", "microsoft office", "ms office", "office 365"]],
  ia: ["Inteligência Artificial", ["inteligencia artificial", "\\bia\\b", "\\bllms?\\b", "prompt", "chatgpt", "claude", "\\bgpt"]],
  automacao: ["Automação", ["automa"]],
  agil: ["Metodologias ágeis", ["\\bageis?\\b", "agil", "scrum", "sprint"]],
  kanban: ["Kanban", ["kanban", "\\bcards?\\b"]],
  documentacao: ["Documentação", ["documenta", "base de conhecimento", "\\bsops?\\b", "\\bfaqs?\\b", "procedimento"]],
  processos: ["Processos e melhoria contínua", ["processo", "melhoria continua", "eficiencia"]],
  logistica: ["Logística e estoque", ["logistic", "estoque", "inventario", "almoxarifado"]],
  ingles: ["Inglês", ["ingles", "english"]],
  comunicacao: ["Comunicação", ["comunic"]],
  seguranca: ["Segurança da informação", ["seguranca"]],
  fornecedores: ["Fornecedores", ["fornecedor"]],
  administrativo: ["Rotinas administrativas", ["administrativ"]],
  priorizacao: ["Priorização", ["prioriza"]],
  configuracao: ["Configuração de sistemas", ["configur", "parametriz"]],
  stakeholders: ["Stakeholders", ["stakeholder", "times internos", "areas internas", "equipes internacionais"]],
  // Termos gerais de mercado (quem tem ou não tem depende do perfil importado).
  jira: ["Jira", ["\\bjira"]],
  slack: ["Slack", ["\\bslack"]],
  linux: ["Linux", ["linux"]],
  windows_server: ["Windows Server / AD", ["windows server", "active directory"]],
  bpmn: ["BPMN / fluxogramas", ["bpmn", "bizagi", "fluxograma", "mapeamento de processos"]],
  power_bi: ["Power BI", ["power ?bi"]],
  sap: ["SAP", ["\\bsap\\b"]],
  itil: ["ITIL", ["\\bitil"]],
  zendesk: ["Zendesk / Freshdesk / GLPI", ["zendesk", "freshdesk", "\\bglpi", "otrs", "movidesk"]],
  datadog: ["Datadog / Grafana", ["datadog", "grafana", "kibana", "splunk"]],
  pagamentos: ["Meios de pagamento / Pix", ["\\bpix\\b", "boleto", "meios de pagamento", "adquir"]],
  docker: ["Docker", ["docker", "container"]],
  kubernetes: ["Kubernetes", ["kubernetes", "\\bk8s"]],
  react: ["React", ["\\breact(\\.?js)?\\b(?! native)"]],
  typescript: ["TypeScript", ["typescript", "\\bts\\b"]],
  angular: ["Angular", ["angular"]],
  vue: ["Vue.js", ["\\bvue"]],
  nextjs: ["Next.js", ["next\\.?js"]],
  tailwind: ["Tailwind / Sass", ["tailwind", "\\bsass\\b", "\\bscss\\b", "bootstrap"]],
  ux_ui: ["UX/UI / Figma", ["figma", "\\bux\\b", "\\bui\\b", "prototip"]],
  acessibilidade: ["Acessibilidade web", ["acessibilidade", "wcag"]],
  spring: ["Spring Boot", ["spring"]],
  django: ["Django / Flask / FastAPI", ["django", "flask", "fastapi"]],
  express: ["Express / NestJS", ["express(\\.js)?\\b", "nestjs", "nest\\.js"]],
  nosql: ["MongoDB / NoSQL / Redis", ["mongo", "nosql", "redis", "dynamodb"]],
  microsservicos: ["Microsserviços", ["microsservic", "microservic", "mensageria", "rabbitmq", "kafka"]],
  ci_cd: ["CI/CD", ["ci ?/ ?cd", "pipeline", "github actions", "jenkins"]],
  terraform: ["Terraform / IaC", ["terraform", "infraestrutura como codigo", "\\biac\\b"]],
  graphql: ["GraphQL", ["graphql"]],
  clean_code: ["Clean Code / SOLID", ["clean code", "\\bsolid\\b", "design patterns", "arquitetura limpa", "clean architecture"]],
  testes_unit: ["Testes unitários", ["testes? unitari", "tdd", "xunit", "junit", "pytest"]],
  flutter: ["Flutter / React Native", ["flutter", "react native", "\\bdart\\b"]],
  pandas: ["Pandas / NumPy", ["pandas", "numpy"]],
  etl: ["ETL / pipelines de dados", ["\\betl\\b", "airflow", "data ?lake", "data warehouse", "spark"]],
  machine_learning: ["Machine Learning", ["machine learning", "aprendizado de maquina", "scikit", "tensorflow", "pytorch"]],
  estatistica: ["Estatística", ["estatistic"]],
  tableau: ["Tableau / Looker", ["tableau", "looker", "metabase"]],
  lean: ["Lean / Six Sigma", ["\\blean\\b(?! code)", "six sigma", "green belt"]],
  espanhol: ["Espanhol", ["espanhol", "spanish"]],
  folha: ["RH / Folha de pagamento", ["folha de pagamento", "esocial", "departamento pessoal"]],
  crm_outros: ["Salesforce / HubSpot / Pipedrive", ["salesforce", "hubspot", "pipedrive", "rd station"]],
  hardware: ["Hardware / manutenção de micros", ["hardware", "manutencao (basica |preventiva |corretiva )?de (computadores|micros|notebooks|equipamentos de ti|perifericos)", "perifericos", "formatac", "montagem de (computadores|micros)"]],
  impressoras: ["Impressoras", ["impressora"]],
  office365: ["Microsoft 365 / Exchange / Intune", ["office 365", "microsoft 365", "\\bm365", "exchange", "intune", "azure ad", "entra id"]],
  virtualizacao: ["Virtualização (VMware/Hyper-V)", ["vmware", "hyper-?v", "virtualiza"]],
  firewall: ["Firewall / switches / cabeamento", ["firewall", "fortinet", "pfsense", "cabeamento", "\\bswitch(es)?\\b", "\\bvlan"]],
  telefonia: ["Telefonia (PABX/VoIP)", ["pabx", "voip", "telefonia"]],
  erp: ["ERP (TOTVS/Protheus/SAP B1)", ["\\berp\\b", "totvs", "protheus", "sankhya", "senior sistemas", "benner", "linx"]],
  mobile: ["Android / iOS", ["android", "\\bios\\b", "smartphones?"]],
  campo: ["Atendimento em campo / visitas", ["em campo", "visitas? tecnicas?", "deslocamento", "disponibilidade para viagens"]],
  linguagens_outras: ["Outras linguagens (PHP, Go, Ruby…)", ["\\bphp\\b", "golang", "\\bkotlin", "\\bruby\\b", "delphi", "\\bc\\+\\+"]],
  testes: ["Testes automatizados", ["testes? automatizad", "selenium", "cypress", "\\bjest\\b", "\\bqa\\b"]],
  excel_avancado: ["Excel avançado / VBA", ["excel avancado", "\\bvba\\b", "macros?\\b", "tabela dinamica", "procv"]],
  metas: ["Metas de vendas", ["\\bmetas?\\b"]],
  mysql_oracle: ["MySQL / Oracle / SQL Server", ["mysql", "oracle", "sql server"]],
};

const compilar = (dic) => Object.fromEntries(Object.entries(dic).map(([id, [, pads]]) => [id, pads.map((p) => new RegExp(p, "g"))]));
let compilados = compilar(DICIONARIO);
let EXTRAS = {};

// Termos próprios do perfil (habilidades que não estão no dicionário, ex.: "Bitrix24", "Laravel").
export function registrarTermos(extras = {}) {
  EXTRAS = extras;
  compilados = compilar({ ...DICIONARIO, ...EXTRAS });
}
export const dicionarioCompleto = () => ({ ...DICIONARIO, ...EXTRAS });

// Termos muito genéricos valem menos na pontuação.
export const PESO = { cliente: 0.4, comunicacao: 0.4, atendimento: 0.7, processos: 0.6, dados: 0.6, desenvolvimento: 0.8,
  configuracao: 0.6, api: 0.9, administrativo: 0.5, stakeholders: 0.6 };
export const peso = (id) => PESO[id] ?? 1;

export const rotulo = (id) => DICIONARIO[id]?.[0] ?? EXTRAS[id]?.[0] ?? id;

// Conta ocorrências de cada termo no texto normalizado.
export function contarTermos(textoNorm) {
  const r = {};
  for (const [id, regs] of Object.entries(compilados)) {
    let n = 0;
    for (const re of regs) n += (textoNorm.match(re) || []).length;
    if (n) r[id] = n;
  }
  return r;
}
