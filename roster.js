export function peerRoute(n) {
  return Array.from({ length: n }, (_, i) => (i + 1) % n);
}
export function together(team, fn) {
  return Promise.all(team.map(fn));
}
export function extraArtist(i) {
  const roles = [
    "Reflected color",
    "Atmosphere",
    "Edges and movement",
    "Deep shadows",
    "Warm accents",
    "Cool transitions",
  ];
  return {
    name:
      [
        "Noor",
        "Milo",
        "Ada",
        "Kai",
        "Lina",
        "Theo",
        "Vera",
        "Remy",
        "Elio",
        "Rue",
        "Nico",
        "Mae",
        "Hugo",
        "June",
      ][i - 4] ?? "Artist " + (i + 1),
    role: roles[(i - 4) % roles.length],
    choice: "",
  };
}

export function allowedModel(id) {
  return typeof id === "string" && id.trim().length > 0;
}
export function requireModel(model) {
  if (!allowedModel(model?.model) || !model.provider)
    throw Error("Choose a model from Pi Settings.");
}
export function defaultModel(options) {
  const rank = (id) =>
    /(?:^|[-/])astra$/i.test(id) ? 2 : /(?:^|[-/])sol$/i.test(id) ? 1 : 0;
  return options
    .filter((o) => allowedModel(o.model.model))
    .sort((a, b) => {
      const x = a.model.model,
        y = b.model.model;
      return (
        rank(y) - rank(x) ||
        (rank(x)
          ? y.localeCompare(x, "en", { numeric: true })
          : Number(!!b.reasoning) - Number(!!a.reasoning))
      );
    })[0];
}

// Pi normalizes the requested level to each provider's supported range.
export function sessionModel(option, requested, levels) {
  if (!option) return undefined;
  const thinking = option.reasoning
    ? levels.includes(requested)
      ? requested
      : "medium"
    : "off";
  return { ...option.model, thinking };
}
