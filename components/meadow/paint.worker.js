import { makePaint, makeCoast } from './meadow.js'
import { strip } from './strip.js'

// Chega uma mensagem com números simples (nada de funções).
self.onmessage = ({ data: { seed, island } }) => {
  const paint = makePaint()
  paint.seed([strip(makeCoast, seed, island)]) // os ~570 ms, agora fora da main thread

  // O segundo argumento é a lista de "transferables": os buffers são
  // entregues para a main thread sem cópia.
  self.postMessage({ data: paint.data, depth: paint.depth }, [
    paint.data.buffer,
    paint.depth.buffer,
  ])
}
