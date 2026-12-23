export function proposal(text) {
  const value = String(text).trim();
  try {
    const obj = JSON.parse(
      value.slice(value.indexOf("{"), value.lastIndexOf("}") + 1),
    );
    if (typeof obj.reply !== "string" || !obj.reply.trim()) throw Error();
    return {
      reply: obj.reply,
      brief:
        typeof obj.brief === "string" ? obj.brief.trim().slice(0, 1500) : "",
      query:
        typeof obj.query === "string" ? obj.query.trim().slice(0, 120) : "",
    };
  } catch {
    return { reply: value, brief: "", query: "" };
  }
}
export function localMatches(query, collection) {
  const clean = (s) =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  const tokens = clean(query)
    .split(" ")
    .filter((t) => t.length > 1 && t !== "the");
  return collection.filter(
    (g) =>
      g.jpeg &&
      tokens.length &&
      tokens.every(
        (t) => clean(g.title + " " + g.artist).includes(t) || g.match.test(t),
      ),
  );
}
export function chicago(rows) {
  return rows
    .filter(
      (r) =>
        r.is_public_domain === true &&
        Number.isSafeInteger(r.id) &&
        /^[a-f0-9-]{32,36}$/i.test(r.image_id),
    )
    .slice(0, 4)
    .map((r) => {
      const base = "https://www.artic.edu/iiif/2/" + r.image_id + "/full/";
      return {
        title: r.title,
        artist: r.artist_title || "Unknown artist",
        date: r.date_display,
        source: "Art Institute of Chicago",
        url: "https://www.artic.edu/artworks/" + r.id,
        thumb: base + "400,/0/default.jpg",
        image: base + "843,/0/default.jpg",
      };
    });
}
export function articles(rows) {
  return rows
    .filter(
      (r) =>
        /^https:\/\/(?:thumb|upload)\.wikimedia\.org\/wikipedia\//.test(
          r.thumbnail?.source,
        ) && Number.isSafeInteger(r.pageid),
    )
    .sort((a, b) => a.index - b.index)
    .slice(0, 4)
    .map((r) => ({
      title: r.title,
      artist: r.description || "Check the article for attribution",
      source: "Wikipedia",
      url: "https://en.wikipedia.org/?curid=" + r.pageid,
      thumb: r.thumbnail.source,
      image: r.thumbnail.source,
    }));
}
export async function lookup(query, collection, signal) {
  const opts = { signal, credentials: "omit", referrerPolicy: "no-referrer" };
  async function get(url) {
    const res = await fetch(url, opts);
    if (!res.ok) throw Error("Collection unavailable");
    return res.json();
  }
  const q = encodeURIComponent(query);
  const results = await Promise.allSettled([
    get(
      "https://api.artic.edu/api/v1/artworks/search?q=" +
        q +
        "&query%5Bterm%5D%5Bis_public_domain%5D=true&fields=id,title,artist_title,date_display,image_id,is_public_domain&limit=8",
    ).then((r) => chicago(r.data)),
    get(
      "https://en.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&generator=search&gsrlimit=6&gsrsearch=" +
        q +
        "&prop=pageimages%7Cdescription&pithumbsize=1000&pilicense=free",
    ).then((r) => articles(r.query?.pages || [])),
  ]);
  const local = localMatches(query, collection);
  return {
    items: [
      ...local,
      ...results.flatMap((r) => (r.status === "fulfilled" ? r.value : [])),
    ],
    missing:
      results[0].status === "rejected"
        ? "Art Institute of Chicago"
        : "Wikipedia",
    failed: results.filter((r) => r.status === "rejected").length,
  };
}
