const words = (s) =>
  new Set(
    (s.toLowerCase().match(/[a-z0-9]+/g) || [])
      .filter(
        (w) =>
          w.length > 1 &&
          !"what when where which who why can how does do are the and with for from that our about policy tell please give have this there many should you your need steps procedure"
            .split(" ")
            .includes(w),
      )
      .map((w) => w.replace(/^calibrat.*$/, "calibrate").replace(/s$/, "")),
  );
export function search(docs, q, scope) {
  const keys = words(q),
    hits = [];
  for (const d of docs.filter((d) => !scope || scope === d.name))
    d.pages.forEach((p, i) => {
      for (const excerpt of p.match(/[\s\S]{1,720}(?:\s|$)|[\s\S]{1,720}/g) ||
        []) {
        const tokens = words(excerpt),
          title = words(d.name),
          score = [...keys].reduce(
            (n, k) => n + Number(tokens.has(k)) + 0.25 * Number(title.has(k)),
            0,
          );
        if (score >= 1)
          hits.push({ name: d.name, page: i + 1, excerpt, score });
      }
    });
  hits.sort((a, b) => b.score - a.score);
  const sources = hits
    .filter((x) => x.score >= hits[0].score * 0.8)
    .slice(0, 3);
  return {
    sources,
    answer:
      sources
        .map((s, i) => s.excerpt.trim() + " [" + (i + 1) + "]")
        .join("\n\n") ||
      "No matching passage found. Try a specific term or select another source.",
  };
}
