export const TEST_INTERVAL_DAYS = 30;

export const dayKey = (d) => {
  const x = new Date(d);
  return x.getFullYear() + "-" + String(x.getMonth() + 1).padStart(2, "0") + "-" + String(x.getDate()).padStart(2, "0");
};

export function isoWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
}

export function computeDeepStats(history) {
  const byDay = {};
  history.forEach(w => { const k = dayKey(w.date); byDay[k] = (byDay[k] || 0) + (w.duration || 0); });

  const keys = Object.keys(byDay).sort();
  let longest = 0, run = 0, prev = null;
  keys.forEach(k => {
    const d = new Date(k + "T12:00:00");
    if (prev && Math.round((d - prev) / 86400000) === 1) run++; else run = 1;
    longest = Math.max(longest, run);
    prev = d;
  });

  const today = new Date(); today.setHours(12, 0, 0, 0);
  const dow = (today.getDay() + 6) % 7; // 0 = mandag
  const start = new Date(today); start.setDate(start.getDate() - dow - 11 * 7);
  const cells = [];
  for (let i = 0; i < 12 * 7; i++) {
    const d = new Date(start); d.setDate(start.getDate() + i);
    const k = dayKey(d);
    cells.push({ key: k, future: d > today, sec: byDay[k] || 0, date: d });
  }

  const weeks = [];
  for (let w = 7; w >= 0; w--) {
    const ws = new Date(today); ws.setDate(today.getDate() - dow - w * 7);
    let sec = 0;
    for (let i = 0; i < 7; i++) { const d = new Date(ws); d.setDate(ws.getDate() + i); sec += byDay[dayKey(d)] || 0; }
    weeks.push({ label: "u" + isoWeek(ws), min: Math.round(sec / 60) });
  }

  const areaCount = {}, lastByArea = {};
  history.forEach(w => (w.areas || []).forEach(a => {
    areaCount[a] = (areaCount[a] || 0) + 1;
    const t = new Date(w.date).getTime();
    if (!lastByArea[a] || t > lastByArea[a]) lastByArea[a] = t;
  }));

  return { byDay, longest, cells, weeks, areaCount, lastByArea, activeDays: keys.length };
}

