---
title: Tirando os gatos da thread principal
date: '2026-12-03'
tags: ['web-performance', 'three-js', 'web-workers']
draft: false
summary: Os gatos da página inicial são esculpidos com matemática antes de serem desenhados. Essa matemática travava a página por cerca de um segundo, então agora ela roda em Web Workers.
---

Os dois gatos da página inicial não são modelos 3D carregados de um arquivo. Eles são esculpidos quando a página abre: um punhado de formas arredondadas (elipsoides para o corpo e a cabeça, cones para as patas, as orelhas e o rabo) são derretidas juntas numa única superfície lisa, e o pelo é pintado depois.

Isso é muita conta. Levava cerca de **600 ms** para os gatos e mais **570 ms** para o campo pintado atrás deles, e tudo rodava na thread principal, a mesma que responde a cliques e rolagens.

## O que o navegador estava fazendo

Por mais ou menos um segundo depois de carregar, a página não respondia a nada. O Lighthouse mostrava isso como _Total Blocking Time_, e dava para sentir: a primeira rolagem engasgava.

A solução vem de perceber que esse trabalho não precisa do DOM nem de WebGL. É matemática pura, que transforma números em números, e esse tipo de trabalho pode ir para um [Web Worker](https://developer.mozilla.org/pt-BR/docs/Web/API/Web_Workers_API).

## O worker

O worker recebe uma mensagem, faz a escultura e devolve o resultado:

```js:components/organisms/meadow/cats.worker.js
import { sculptCats } from './cat-bodies.js'

self.onmessage = () => {
  const bodies = sculptCats()
  const buffers = Object.values(bodies).flatMap((b) => [
    b.position.buffer,
    b.normal.buffer,
    b.color.buffer,
  ])
  self.postMessage(bodies, buffers)
}
```

O segundo argumento do `postMessage` é a parte importante. Ele lista os buffers que devem ser _transferidos_ em vez de copiados: a posse da memória passa para a thread principal, e nenhum tempo é gasto duplicando os dados dos vértices.[^transfer]

## Três coisas que fizeram funcionar

1. **Separar o módulo.** O código da escultura foi para um arquivo próprio, `cat-bodies.js`, que nunca toca em `document` nem em `window`. Tudo o que um worker importa precisa seguir essa regra.
2. **Começar cedo.** Os dois workers começam antes de o código do three.js terminar de baixar, então a matemática roda enquanto a rede já está ocupada.
3. **Manter um plano B.** Se um worker falhar, a página faz o trabalho na thread principal, exatamente como antes. Mais devagar, mas nunca quebrado.

> O código mais rápido é o que não roda na thread principal.

Os gatos continuam exatamente iguais. Só não fazem mais a página esperar por eles.

[^transfer]: Um buffer transferido fica vazio do lado que o enviou. Aqui não tem problema, porque o worker não tem mais nada a fazer depois de responder.
