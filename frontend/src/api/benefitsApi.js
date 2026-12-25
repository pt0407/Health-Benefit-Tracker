import axios from "axios";

// Request/response shapes are defined in backend/models/ (shared contract).
// The deployed backend. The old VITE_API_URL setting is deliberately not read:
// Vercel still holds the previous server's address there. To point a build
// somewhere else, set VITE_CIVIS_API_URL. Local dev uses the Vite proxy.
const DEFAULT_API_URL = import.meta.env.PROD ? "https://civis-api.onrender.com/api" : "/api";
const api = axios.create({ baseURL: import.meta.env.VITE_CIVIS_API_URL || DEFAULT_API_URL });

// health: false skips the AI health coverage check, so it answers in about a second
// instead of most of a minute.
export async function matchBenefits(profile, { health = true } = {}) {
  const { data } = await api.post("/match", profile, health ? undefined : { params: { health: false } });
  return data;
}

export async function listPrograms() {
  const { data } = await api.get("/programs");
  return data;
}

export async function getProgram(programId) {
  const { data } = await api.get(`/programs/${programId}`);
  return data;
}

export async function checkInsurance(profile) {
  const { data } = await api.post("/insurance-check", profile);
  return data;
}

// Downloads the application-worksheet PDF for a finished match.
export async function exportWorksheetPdf(profile, result) {
  const { data } = await api.post(
    "/export/pdf",
    { profile, result },
    { responseType: "blob" },
  );
  const url = URL.createObjectURL(new Blob([data], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "civis-worksheet.pdf";
  a.click();
  // Revoking right away can cancel the download in some browsers.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

// "What if my income changes?": the rules-only matcher at a grid of incomes.
export async function getIncomeScenarios(profile) {
  const { data } = await api.post("/income-scenarios", profile);
  return data;
}

// Ask Civis: a question answered from the program records, with sources.
export async function askCivis({ question, history = [], profile }) {
  const { data } = await api.post("/ask", { question, history, ...(profile ? { profile } : {}) });
  return data;
}
