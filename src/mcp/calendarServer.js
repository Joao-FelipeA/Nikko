import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { listarEventos, criarEvento, deletarEvento } from "../tools/calendar.js";
import "dotenv/config";

const server = new Server(
  {
    name: "google-calendar-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "listar_eventos_calendario",
        description: listarEventos.declaration.description,
        inputSchema: {
          type: "object",
          properties: {
            calendarId: { type: "string", description: "ID do calendário (padrão: 'primary')" },
            maxResults: { type: "number", description: "Máximo de eventos a retornar" },
            timeMin: { type: "string", description: "Data/hora mínima em formato ISO" },
          },
        },
      },
      {
        name: "criar_evento_calendario",
        description: criarEvento.declaration.description,
        inputSchema: {
          type: "object",
          properties: {
            summary: { type: "string", description: "Título do evento" },
            description: { type: "string", description: "Descrição do evento" },
            startTime: { type: "string", description: "Data/hora de início em formato ISO" },
            endTime: { type: "string", description: "Data/hora de término em formato ISO" },
            calendarId: { type: "string", description: "ID do calendário (padrão: 'primary')" },
          },
          required: ["summary", "startTime", "endTime"],
        },
      },
      {
        name: "deletar_evento_calendario",
        description: deletarEvento.declaration.description,
        inputSchema: {
          type: "object",
          properties: {
            eventId: { type: "string", description: "ID do evento" },
            calendarId: { type: "string", description: "ID do calendário (padrão: 'primary')" },
          },
          required: ["eventId"],
        },
      },
    ],
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    if (name === "listar_eventos_calendario") {
      const result = await listarEventos.function(args || {});
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
    if (name === "criar_evento_calendario") {
      const result = await criarEvento.function(args || {});
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
    if (name === "deletar_evento_calendario") {
      const result = await deletarEvento.function(args || {});
      return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
    }
    throw new Error(`Ferramenta não encontrada: ${name}`);
  } catch (error) {
    return {
      content: [{ type: "text", text: JSON.stringify({ status: "erro", mensagem: error.message }) }],
      isError: true,
    };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Servidor MCP de Google Calendar iniciado via Stdio.");
}

main().catch((error) => {
  console.error("Erro fatal no Servidor MCP:", error);
  process.exit(1);
});
