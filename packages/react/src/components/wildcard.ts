export function matchesWildcard(text: string, pattern: string): boolean {
  const input = Array.from(text.toLowerCase());
  const mask = Array.from(pattern.toLowerCase());
  let i = 0;
  let j = 0;
  let star = -1;
  let retry = 0;
  while (i < input.length) {
    if (mask[j] === "*") {
      star = j++;
      retry = i;
    } else if (mask[j] === "?" || mask[j] === input[i]) {
      i++;
      j++;
    } else if (star >= 0) {
      j = star + 1;
      i = ++retry;
    } else return false;
  }
  while (mask[j] === "*") j++;
  return j === mask.length;
}
