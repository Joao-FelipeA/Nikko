import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { allDefinitions as nutricaoDefinitions } from "../tools/nutricao.js";
import "dotenv/config";

const server = new Server(
  {
    name: "nutricao-mcp",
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
    tools: nutricaoDefinitions.map(def => ({
      name: def.declaration.name,
      description: def.declaration.description,
      inputSchema: def.declaration.parameters,
    })),
  };
});

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;
  const tool = nutricaoDefinitions.find(def => def.declaration.name === name);

  if (!tool) {
    return {
      content: [{ type: "text", text: JSON.stringify({ status: "erro", mensagem: `Ferramenta de nutrição não encontrada: ${name}` }) }],
      isError: true,
    };
  }

  try {
    const result = await tool.function(args || {});
    return { content: [{ type: "text", text: JSON.stringify(result, null, 2) }] };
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
  console.error("Servidor MCP de Nutrição iniciado via Stdio.");
}

main().catch((error) => {
  console.error("Erro fatal no Servidor MCP de Nutrição:", error);
  process.exit(1);
});
