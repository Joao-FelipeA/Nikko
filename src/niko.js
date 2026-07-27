import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import "dotenv/config";
import { GoogleGenAI } from "@google/genai";
import readline from "readline";
import fs from "fs/promises";
import path from "path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";

const historyFilePath = path.join(process.cwd(), "data", "historico.json");

async function loadHistory() {
  try {
    const data = await fs.readFile(historyFilePath, "utf8");
    return JSON.parse(data);
  } catch (error) {
    if (error.code === "ENOENT") {
      console.log("Nenhum histórico encontrado. Iniciando nova conversa.");
      return [];
    } else {
      console.error("Erro ao carregar histórico:", error);
      return [];
    }
  }
}

async function saveHistory(history) {
  try {
    const dir = path.dirname(historyFilePath);
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(historyFilePath, JSON.stringify(history, null, 2), "utf8");
  } catch (error) {
    console.error("Erro ao salvar histórico:", error);
  }
}

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
    console.error("Erro: GEMINI_API_KEY não foi encontrada nas variáveis de ambiente ou no arquivo .env");
    process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });

// Inicializa clientes MCP para os agentes especializados
const calendarClient = new Client();
const nutricaoClient = new Client();

// Conecta os clientes MCP aos seus respectivos servidores via Stdio
await calendarClient.connect(new StdioClientTransport({ spawnCommand: 'node', spawnArgs: [path.join(process.cwd(), 'src', 'mcp', 'calendarServer.js')] }));
await nutricaoClient.connect(new StdioClientTransport({ spawnCommand: 'node', spawnArgs: [path.join(process.cwd(), 'src', 'mcp', 'nutricaoServer.js')] }));

console.log("Clientes MCP para Calendário e Nutrição conectados.");

// Obtém as declarações de ferramentas de cada agente especializado
const calendarToolDeclarationsResponse = await calendarClient.listTools({});
const nutricaoToolDeclarationsResponse = await nutricaoClient.listTools({});

const allDeclarations = [
  ...(calendarToolDeclarationsResponse.tools || []).map(tool => ({
    name: tool.name,
    description: tool.description,
    parameters: tool.inputSchema,
  })),
  ...(nutricaoToolDeclarationsResponse.tools || []).map(tool => ({
    name: tool.name,
    description: tool.description,
    parameters: tool.inputSchema,
  })),
];

// Mapeia nomes de ferramentas para seus respectivos clientes MCP
const toolNameToClientMap = new Map();
(calendarToolDeclarationsResponse.tools || []).forEach(tool => toolNameToClientMap.set(tool.name, calendarClient));
(nutricaoToolDeclarationsResponse.tools || []).forEach(tool => toolNameToClientMap.set(tool.name, nutricaoClient));

let contents = await loadHistory(); // Carrega o histórico ao iniciar

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

while (true){

    const query =await new Promise(resolve => {
        rl.question("Usuario:", resolve)
    })

    if (query.toLowerCase() === "/limpar") {
      contents = [];
      await saveHistory(contents);
      console.log("Niko: Histórico de conversa limpo.");
      continue;
    }

    contents.push({
        role: "user",
        parts: [{ text: query}]
    })
    await saveHistory(contents);

    var response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: contents,
        temperature: 0.7,
        config: {
            tools: [{functionDeclarations: allDeclarations}]
        }
    })

    while(response.functionCalls){
        const functionCall = response.candidates[0].content.parts[0].functionCall;

        const functionToExecute = functionCall.name;
        const functionParameters = functionCall.args
        
        const targetClient = toolNameToClientMap.get(functionToExecute);

        let result;
        if (targetClient) {
            try {
                const toolResponse = await targetClient.callTool({ name: functionToExecute, arguments: functionParameters });
                result = JSON.parse(toolResponse.content[0].text);
            } catch (error) {
                console.error(`Erro ao chamar a ferramenta MCP ${functionToExecute}:`, error);
                result = { status: "erro", mensagem: `Erro ao chamar a ferramenta MCP: ${error.message}` };
            }
        } else {
            result = { status: "erro", mensagem: `Ferramenta '${functionToExecute}' não encontrada ou não associada a um agente.` };
        }

        const functionResponse = {
            role: "user",
            parts: [{
                functionResponse: {
                    name: functionToExecute,
                    response: {result: result}
                }
            }]
        };
        contents.push(functionResponse)
        await saveHistory(contents);

        response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: contents,
            config:{
                tools: [{functionDeclarations: allDeclarations}]
            }
        })
    }

    const modelText = response.candidates[0].content.parts[0].text;
    console.log("Niko: ", modelText);
    contents.push({ role: "model", parts: [{ text: modelText }] }); // Adiciona a resposta do modelo ao histórico
    await saveHistory(contents);
}
