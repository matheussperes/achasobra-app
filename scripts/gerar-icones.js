/**
 * Gera os ícones placeholder do app (PNG sólido na cor da marca #064E3B).
 * Roda automaticamente no postinstall — os PNGs não ficam no git.
 * Trocar pela arte final antes de publicar nas lojas.
 */
const zlib = require('zlib')
const fs = require('fs')
const path = require('path')

function crc32(buf) {
  const t = []
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    t[n] = c
  }
  let c = 0xffffffff
  for (const b of buf) c = t[(c ^ b) & 0xff] ^ (c >>> 8)
  return (c ^ 0xffffffff) >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

function pngSolido(tamanho, [r, g, b]) {
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(tamanho, 0)
  ihdr.writeUInt32BE(tamanho, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  const raw = Buffer.alloc(tamanho * (1 + tamanho * 4))
  for (let y = 0; y < tamanho; y++) {
    const linha = y * (1 + tamanho * 4)
    raw[linha] = 0 // filtro none
    for (let x = 0; x < tamanho; x++) {
      const i = linha + 1 + x * 4
      raw[i] = r
      raw[i + 1] = g
      raw[i + 2] = b
      raw[i + 3] = 255
    }
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

const VERDE_ESCURO = [0x06, 0x4e, 0x3b]
const dir = path.join(__dirname, '..', 'assets', 'images')
fs.mkdirSync(dir, { recursive: true })

for (const nome of ['icon.png', 'adaptive-icon.png']) {
  const destino = path.join(dir, nome)
  if (!fs.existsSync(destino)) {
    fs.writeFileSync(destino, pngSolido(1024, VERDE_ESCURO))
    console.log(`[icones] gerado ${nome}`)
  }
}
