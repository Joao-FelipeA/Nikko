# AGENTS.md

Instruções e contexto para agentes de IA trabalhando no repositório Niko.

## Visão Geral & Arquitetura

Niko é um sistema multi-agentes conversacional CLI (Node.js ESM) que atua como acompanhante de dieta no estilo pet virtual. Ele é integrado à API do Google Gemini (`gemini-2.5-flash`) com function calling e delega tarefas a agentes especializados via Model Context Protocol (MCP).

- **Agente Orquestrador:** `src/niko.js` (loop CLI usando `readline` do Node.js, gerencia a conversa e delega para sub-agentes)
- **Agente de Nutrição (MCP Server):** `src/mcp/nutricaoServer.js` (expõe ferramentas de nutrição de `src/tools/nutricao.js`)
- **Agente de Google Calendar (MCP Server):** `src/mcp/calendarServer.js` (expõe ferramentas de calendário de `src/tools/calendar.js`)
- **Ferramentas de Nutrição:** `src/tools/nutricao.js`
- **Ferramentas de Google Calendar:** `src/tools/calendar.js`

*Nota sobre estrutura:* Os arquivos de código estão em `src/`. O diretório `data/` é usado para persistência do histórico.

## Padrão de Ferramentas (Function Calling & MCP)

Ferramentas são definidas em módulos `src/tools/*.js` exportando um array `allDefinitions`. Cada elemento segue o contrato:

```js
const minhaFerramenta = {
  function: (params) => { /* lógica do cálculo */ },
  declaration: {
    name: "minhaFerramenta",
    description: "Descrição usada pelo Gemini",
    parameters: {
      type: "OBJECT",
      properties: { /* schema do Gemini */ },
      required: [ /* parâmetros obrigatórios */ ]
    }
  }
};
```

Os servidores MCP (`src/mcp/*.js`) expõem essas `declaration`s ao agente orquestrador (`src/niko.js`), que as combina em `allDeclarations` para o Gemini. Quando o Gemini invoca uma ferramenta, o orquestrador encaminha a chamada ao servidor MCP do agente especializado correspondente.

## Comandos

```bash
npm install              # Instalar dependências (@google/genai, dotenv, @modelcontextprotocol/sdk, googleapis)
npm start                # Iniciar o agente orquestrador Niko (corrigido em package.json)
npm start:calendar-mcp   # Iniciar o servidor MCP para o Google Calendar (DEVE ser executado em paralelo)
npm start:nutricao-mcp   # Iniciar o servidor MCP para Nutrição (DEVE ser executado em paralelo)
node --test              # Test runner nativo do Node.js (usar se adicionar testes)
```

**IMPORTANTE:** Para que o sistema multi-agentes funcione, `npm start:calendar-mcp` e `npm start:nutricao-mcp` DEVEM ser executados **antes** de `npm start`. Eles devem continuar rodando em processos separados enquanto o Niko estiver ativo.

## Cuidados e Pegadinhas Específicas

1.  **Caminho das pastas (`src/` vs `scr/`):** O código fonte reside em `src/`. O `package.json` foi corrigido para apontar corretamente.
2.  **Segurança da API Key:** A chave da API do Gemini deve estar em `process.env.GEMINI_API_KEY` via `.env`. Use `.env.example` como modelo e nunca faça commit de chaves.
3.  **Credenciais do Google Calendar:** As ferramentas de calendário dependem das variáveis de ambiente `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` no `.env`.
4.  **Stubs de Ferramentas e Conversão de Unidades:**
    *   As funções em `src/tools/nutricao.js` são stubs vazios (`() => {}`) e aguardam implementação.
    *   `calcularIMC`: `altura` em centímetros (`INTEGER`). Converta para metros.
    *   Atente para o tipo retornado nas respostas das ferramentas passadas de volta no `functionResponse`.
5.  **Persistência do Histórico:** O agente Niko carrega e salva o histórico da conversa em `data/historico.json`. Use o comando `/limpar` na CLI para resetar.
6.  **Resiliência e Erros:** O orquestrador (`src/niko.js`) possui tratamento de erros básico para chamadas à API do Gemini e execução de ferramentas via MCP.
7.  **Tom de Voz do Agente:** Mantenha um tom acolhedor, empático e amigável. Evite linguagem fria ou julgadora.


