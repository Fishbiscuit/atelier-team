// Only close arrays at an explicit object boundary. Never complete an
// unfinished object or guess missing data. Callers still validate the shape.
export function readObject(text) {
  const source = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try {
    return JSON.parse(source);
  } catch {
    const stack = [];
    let quoted = false,
      start = 0,
      fixed = "";
    for (let i = 0; i < source.length; i++) {
      const c = source[i];
      if (quoted) {
        if (c === "\\") i++;
        else if (c === '"') quoted = false;
      } else if (c === '"') quoted = true;
      else if (c === "[" || c === "{") stack.push(c);
      else if (c === "]" || c === "}") {
        if (c === "}" && stack.at(-1) === "[") {
          fixed += source.slice(start, i);
          start = i;
          while (stack.at(-1) === "[") {
            stack.pop();
            fixed += "]";
          }
        }
        if (stack.pop() !== (c === "]" ? "[" : "{")) break;
      }
    }
    if (start && !stack.length && !quoted) {
      try {
        return JSON.parse(fixed + source.slice(start));
      } catch {
        // Other syntax errors require a new response.
      }
    }
    throw Error(
      "The artist returned incomplete or invalid painting instructions.",
    );
  }
}
