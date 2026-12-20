import { generateProgramForAssessment } from "./generate-program";

type DemoState = {
  assessment?: Record<string, unknown>;
  program?: ReturnType<typeof generateProgramForAssessment> & { _id: string };
};
const storageKey = "football-dna-pages-v1";

export async function appFetch(input: string, init?: RequestInit): Promise<Response> {
  if (process.env.NEXT_PUBLIC_PAGES_MODE !== "1") return fetch(input, init);
  const url = new URL(input, window.location.origin);
  const method = init?.method || "GET";
  const response = (data: unknown, status = 200) => new Response(JSON.stringify(data), {
    status, headers: { "Content-Type": "application/json" }
  });
  try {
    const state: DemoState = JSON.parse(localStorage.getItem(storageKey) || "{}");
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    const save = () => localStorage.setItem(storageKey, JSON.stringify(state));
    if (url.pathname === "/api/assessment") {
      if (method === "GET") return response({ success: true, data: state.assessment || null });
      if (method === "POST") {
        state.assessment = body;
        save();
        return response({ success: true, data: state.assessment });
      }
    }
    if (url.pathname === "/api/program") {
      if (method === "GET") return state.program
        ? response({ success: true, data: state.program })
        : response({ success: false, message: "No active program" }, 404);
      if (method === "POST") {
        if (!state.assessment) return response({ success: false, error: "Please complete your player assessment first." }, 400);
        state.program = { ...generateProgramForAssessment(state.assessment), _id: crypto.randomUUID() };
        save();
        return response({ success: true, data: state.program });
      }
    }
    if (url.pathname === "/api/session" && method === "PATCH") {
      const session = state.program?.sessions.find(s => s.dayNumber === body.dayNumber);
      if (!session || !state.program || state.program._id !== body.programId)
        return response({ success: false, error: "Session not found" }, 404);
      session.completed = Boolean(body.feedback?.completed);
      session.feedback = body.feedback;
      save();
      return response({ success: true, data: state.program });
    }
    return response({ success: false, error: "Unknown request" }, 404);
  } catch {
    return response({ success: false, error: "Local storage is unavailable." }, 500);
  }
}
