// The first marker escapes a literal, the second introduces a long match.
// The remaining markers encode lengths 4–15 directly. The build shares this alphabet.
export const markers = '~$^|!?&_VOWXY@'

export function unpack(s) {
  let out = '',
    i = 0
  const digit = () => {
    const n = s.charCodeAt(i++) - 35
    return n > 57 ? n - 1 : n // Printable base 90, skipping the backslash
  }
  while (i < s.length) {
    const c = s[i++]
    const tag = markers.indexOf(c)
    if (tag < 0) out += c
    else if (!tag) out += s[i++]
    else {
      const offset = out.length - 1 - digit() * 90 - digit()
      const length = tag === 1 ? markers.length + 2 + digit() : tag + 2
      out += out.slice(offset, offset + length)
    }
  }
  return out
}
