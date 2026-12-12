// Printable LZ references store two look-back digits and a length. Only CSS is decoded.
export function unpack(s) {
  let out = '',
    i = 0
  const digit = () => s.charCodeAt(i++) - 35
  while (i < s.length) {
    const c = s[i++]
    if (c !== '~') out += c
    else {
      const offset = out.length - 1 - digit() * 90 - digit()
      out += out.slice(offset, offset + digit() + 5)
    }
  }
  return out
}
