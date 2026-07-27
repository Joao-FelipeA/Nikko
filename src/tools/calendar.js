import { google } from "googleapis";

function getCalendarClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || "https://developers.google.com/oauthplayground";

  if (!clientId || !clientSecret || !refreshToken) {
    return null;
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);
  oauth2Client.setCredentials({ refresh_token: refreshToken });
  return google.calendar({ version: "v3", auth: oauth2Client });
}

export const listarEventos = {
  function: async ({ calendarId = "primary", maxResults = 10, timeMin }) => {
    const calendar = getCalendarClient();
    if (!calendar) {
      return {
        status: "erro",
        mensagem: "Credenciais do Google Calendar não configuradas no .env (necessário GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN)."
      };
    }
    try {
      const res = await calendar.events.list({
        calendarId,
        timeMin: timeMin || new Date().toISOString(),
        maxResults: Number(maxResults),
        singleEvents: true,
        orderBy: "startTime",
      });
      const events = res.data.items || [];
      return {
        status: "sucesso",
        total: events.length,
        eventos: events.map((e) => ({
          id: e.id,
          summary: e.summary,
          description: e.description || "",
          start: e.start.dateTime || e.start.date,
          end: e.end.dateTime || e.end.date,
        })),
      };
    } catch (err) {
      return { status: "erro", mensagem: err.message };
    }
  },
  declaration: {
    name: "listarEventosCalendario",
    description: "Lista eventos e compromissos agendados no Google Calendar do usuário.",
    parameters: {
      type: "OBJECT",
      properties: {
        calendarId: { type: "STRING", description: "ID do calendário (padrão: 'primary')" },
        maxResults: { type: "INTEGER", description: "Número máximo de eventos a retornar (padrão: 10)" },
        timeMin: { type: "STRING", description: "Data/hora mínima para busca em formato ISO (ex: 2026-07-27T00:00:00Z)" }
      }
    }
  }
};

export const criarEvento = {
  function: async ({ summary, description = "", startTime, endTime, calendarId = "primary" }) => {
    const calendar = getCalendarClient();
    if (!calendar) {
      return {
        status: "erro",
        mensagem: "Credenciais do Google Calendar não configuradas no .env (necessário GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN)."
      };
    }
    try {
      const res = await calendar.events.insert({
        calendarId,
        requestBody: {
          summary,
          description,
          start: { dateTime: startTime },
          end: { dateTime: endTime },
        },
      });
      return {
        status: "sucesso",
        mensagem: "Evento criado no Google Calendar com sucesso.",
        evento: {
          id: res.data.id,
          summary: res.data.summary,
          htmlLink: res.data.htmlLink,
          start: res.data.start,
          end: res.data.end,
        },
      };
    } catch (err) {
      return { status: "erro", mensagem: err.message };
    }
  },
  declaration: {
    name: "criarEventoCalendario",
    description: "Cria um novo evento ou lembrete no Google Calendar do usuário.",
    parameters: {
      type: "OBJECT",
      properties: {
        summary: { type: "STRING", description: "Título do evento (ex: 'Refeição de Dieta', 'Treino de Pernas')" },
        description: { type: "STRING", description: "Descrição ou detalhes do evento" },
        startTime: { type: "STRING", description: "Data/hora de início no formato ISO (ex: '2026-07-27T12:00:00-03:00')" },
        endTime: { type: "STRING", description: "Data/hora de término no formato ISO (ex: '2026-07-27T13:00:00-03:00')" },
        calendarId: { type: "STRING", description: "ID do calendário (padrão: 'primary')" }
      },
      required: ["summary", "startTime", "endTime"]
    }
  }
};

export const deletarEvento = {
  function: async ({ eventId, calendarId = "primary" }) => {
    const calendar = getCalendarClient();
    if (!calendar) {
      return {
        status: "erro",
        mensagem: "Credenciais do Google Calendar não configuradas no .env (necessário GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN)."
      };
    }
    try {
      await calendar.events.delete({ calendarId, eventId });
      return { status: "sucesso", mensagem: `Evento ${eventId} deletado do Google Calendar com sucesso.` };
    } catch (err) {
      return { status: "erro", mensagem: err.message };
    }
  },
  declaration: {
    name: "deletarEventoCalendario",
    description: "Deleta um evento do Google Calendar pelo ID.",
    parameters: {
      type: "OBJECT",
      properties: {
        eventId: { type: "STRING", description: "ID do evento a ser deletado" },
        calendarId: { type: "STRING", description: "ID do calendário (padrão: 'primary')" }
      },
      required: ["eventId"]
    }
  }
};

export const calendarDefinitions = [listarEventos, criarEvento, deletarEvento];
