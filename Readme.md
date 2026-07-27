# Niko 🤖🥗

**Niko** é um agente de IA conversacional que serve de "cérebro" para um robô de estimação inspirado no conceito de **Tamagotchi**, criado para acompanhar pessoas durante o processo de dieta e reeducação alimentar.

A ideia é simples: mudar hábitos alimentares é difícil, e é ainda mais difícil quando você sente que está fazendo isso sozinho. O Niko existe para ser esse companheiro — conversa com o usuário, entende o contexto nutricional dele, ajuda a organizar a rotina no calendário e usa ferramentas especializadas para calcular dados como IMC e composição corporal, ou sugerir pratos, sempre mantendo um tom acolhedor.

## Arquitetura

O Niko é um **sistema multi-agentes**: um agente orquestrador conversa com o usuário e delega tarefas a agentes especializados, cada um exposto como um **servidor MCP (Model Context Protocol)**.

- **Agente Orquestrador** (`src/niko.js`) — loop CLI via `readline`, gerencia a conversa com o Gemini e delega chamadas de ferramenta aos agentes especializados.
- **Agente de Nutrição** (`src/mcp/nutricaoServer.js`) — servidor MCP que expõe as ferramentas de `src/tools/nutricao.js`.
- **Agente de Google Calendar** (`src/mcp/calendarServer.js`) — servidor MCP que expõe as ferramentas de `src/tools/calendar.js`.

## Stack

- **Runtime:** Node.js (ESM)
- **IA:** [`@google/genai`](https://www.npmjs.com/package/@google/genai) (Google Gemini, modelo `gemini-2.5-flash`) com function calling
- **Comunicação entre agentes:** [`@modelcontextprotocol/sdk`](https://www.npmjs.com/package/@modelcontextprotocol/sdk) (MCP)
- **Integração externa:** `googleapis` (Google Calendar)
- **Configuração:** `dotenv`
- **Interface atual:** CLI via `readline` (ainda sem front-end/hardware integrado)

## Como funciona

1. O usuário digita uma mensagem no terminal.
2. O orquestrador (`src/niko.js`) envia a mensagem ao Gemini junto com as `declarations` de todas as ferramentas disponíveis (combinadas dos servidores MCP em `allDeclarations`).
3. Se o Gemini decidir usar uma ferramenta (ex: calcular IMC, criar evento no calendário), ele retorna uma `functionCall`.
4. O orquestrador encaminha essa chamada ao servidor MCP do agente especializado correspondente (nutrição ou calendário), que executa a função e retorna o resultado.
5. O resultado volta ao Gemini como `functionResponse`, que gera a resposta final em linguagem natural.
6. O histórico da conversa é persistido em `data/historico.json` entre sessões.

## Estrutura do projeto

```
niko/
├── src/
│   ├── niko.js                  # agente orquestrador (loop CLI)
│   ├── mcp/
│   │   ├── nutricaoServer.js    # servidor MCP do agente de nutrição
│   │   └── calendarServer.js    # servidor MCP do agente de Google Calendar
│   └── tools/
│       ├── nutricao.js          # declarations + funções de nutrição
│       └── calendar.js          # declarations + funções de Google Calendar
├── data/
│   └── historico.json           # histórico persistido da conversa
├── package.json
└── README.md
```

## Ferramentas (tools) disponíveis

### Agente de Nutrição (`src/tools/nutricao.js`)

| Ferramenta | Descrição |
|---|---|
| `calcularIMC` | Calcula o Índice de Massa Corporal a partir de peso e altura |
| `calcularGorduraCorporal` | Calcula o percentual de gordura corporal pela fórmula de Jackson-Pollock |
| `calcularMassaGorda` | Calcula a massa gorda a partir do percentual de gordura corporal e peso |
| `calcularMassaMagra` | Calcula a massa magra a partir da massa gorda e peso |
| `montarIdeiasDePrato` | Sugere ideias de pratos com base nos alimentos informados e na Tabela Brasileira de Composição de Alimentos (TACO) |

### Agente de Google Calendar (`src/tools/calendar.js`)

Ferramentas para ajudar o usuário a organizar sua rotina de dieta (ex: lembretes de refeições, agendamento de pesagens) — ver `src/tools/calendar.js` para a lista completa de `declarations`.

> ⚠️ **Status atual:** as funções de nutrição em `src/tools/nutricao.js` ainda são stubs vazios (`() => {}`) aguardando implementação.

## Instalação

### Pré-requisitos
- Node.js instalado
- Uma API key do Google Gemini ([Google AI Studio](https://aistudio.google.com/))
- Credenciais de um projeto no Google Cloud com acesso à API do Google Calendar

```bash
git clone https://github.com/Joao-FelipeA/Niko.git
cd Niko
npm install
```

### Configuração

Crie um `.env` na raiz do projeto (use `.env.example` como modelo) com:

```
GEMINI_API_KEY=sua_chave_aqui
GOOGLE_CLIENT_ID=seu_client_id
GOOGLE_CLIENT_SECRET=seu_client_secret
GOOGLE_REFRESH_TOKEN=seu_refresh_token
```

## Uso

O sistema é multi-processo: os servidores MCP precisam estar rodando **antes** de iniciar o orquestrador, e devem continuar ativos em paralelo. Em três terminais separados:

```bash
npm start:nutricao-mcp    # 1. servidor MCP de nutrição
npm start:calendar-mcp    # 2. servidor MCP de calendário
npm start                 # 3. agente orquestrador Niko
```

Depois disso, digite suas mensagens após `Usuario:` e o Niko responderá como `Niko:`. Use o comando `/limpar` na CLI para resetar o histórico da conversa.
