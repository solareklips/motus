export const API_TOKEN_KEY = "flexflow_token";

export async function api(path, body) {
  const token = localStorage.getItem(API_TOKEN_KEY);
  const res = await fetch(path, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", ...(token ? { authorization: "Bearer " + token } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || ("Fejl " + res.status));
    err.status = res.status;
    throw err;
  }
  return data;
}

export function userFromData(d) {
  const tests = d.tests || [];
  const last = tests[tests.length - 1];
  return {
    name: d.user.name,
    email: d.user.email,
    mobilityScores: last ? last.scores : null,
    tests: tests.map(t => ({ scores: t.scores, date: t.date })),
    lastTest: last ? last.date : null,
    history: d.workouts || [],
    links: d.links || {},
    prefs: d.prefs || {},
  };
}

