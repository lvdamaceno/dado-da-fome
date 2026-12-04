<div align="center">

# 🎲 Dado da Fome

**Sem ideia do que pedir no iFood? Gire o dado e deixe a sorte decidir.**

[**▶ Jogar agora**](https://lvdamaceno.github.io/dado-da-fome/)

![HTML](https://img.shields.io/badge/HTML-5-e34f26?style=flat-square)
![CSS](https://img.shields.io/badge/CSS-3D-1572b6?style=flat-square)
![JavaScript](https://img.shields.io/badge/JavaScript-puro-f7df1e?style=flat-square&labelColor=222)
![Dependências](https://img.shields.io/badge/depend%C3%AAncias-0-2ea44f?style=flat-square)

</div>

---

## ✨ O que é

Escolher o que comer entre milhares de opções é cansativo. O **Dado da Fome** resolve isso com um dado de **20 faces**, cada uma com um tipo de comida (árabe, churrasco, japonês, pizza, marmita...). Clique, o dado é arremessado, gira, quica e para numa face. Pronto: hoje é dia de aquilo.

## 🎮 Como usar

| Ação | O que acontece |
|---|---|
| **Clique / toque** no dado | Arremessa e sorteia |
| **Clique e arraste** | Gira o dado com a mão para ver todas as faces (tem inércia) |
| `Espaço` ou `Enter` | Sorteia pelo teclado |
| Botão **☰** (canto superior direito) | Lista todas as opções do dado |
| `Esc` | Fecha a lista ou o resultado |

## 🧩 Destaques

- **Dado 3D de verdade**: icosaedro montado só com CSS 3D, sem WebGL nem bibliotecas.
- **Animação fluida a 60 fps**: rotação por quaternions (sem travamentos nem "gimbal lock"), arremesso com quiques, sombra dinâmica e iluminação calculada por face em tempo real.
- **Resultado com festa**: a face sorteada brilha, há uma onda de choque, confete e uma tela de resultado animada.
- **Visual de pedra escura**: textura procedural gerada com SVG, com inscrições em branco e emojis coloridos.
- **Zero dependências, zero build, zero banco de dados**: tudo é HTML, CSS e JavaScript puro.
- **PWA instalável**: funciona offline e pode ser instalado na tela inicial do celular ou do computador.
- **Responsivo**: funciona no desktop e no celular, com suporte a toque.

## 🛠️ Personalize as comidas

Tudo fica em um único arquivo, o [`config.js`](config.js). Cada item da lista `FOODS` é uma face do dado:

```js
const FOODS = [
  { name: 'Pizza',     emoji: '🍕' },
  { name: 'Japonês',   emoji: '🍣' },
  // ...
];

const ROLL_DURATION = 4200; // duração do giro, em milissegundos
```

- O dado tem **20 faces**. Com menos itens, a lista se repete; com mais, só os 20 primeiros entram.
- A lista do botão ☰ se atualiza sozinha.

## 🚀 Rodando localmente

Não precisa instalar nada. Baixe o repositório e abra o `index.html` no navegador:

```bash
git clone https://github.com/lvdamaceno/dado-da-fome.git
cd dado-da-fome
open index.html   # macOS (ou dê duplo clique no arquivo)
```

## 🌐 Publicando seu próprio

1. Faça um fork deste repositório.
2. Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. Em um minuto o site estará em `https://SEU-USUARIO.github.io/dado-da-fome/`.

## 📁 Estrutura

```
├── index.html   estrutura da página
├── style.css    visual, materiais e animações
├── config.js    lista de comidas (edite aqui)
├── app.js       dado 3D, física do giro, arrastar, confete
├── manifest.webmanifest   dados do app instalável (PWA)
├── sw.js        service worker (modo offline)
└── icons/       ícones do app
```

---

<div align="center">
Feito com fome por <a href="https://github.com/lvdamaceno">@lvdamaceno</a> 🍽️
</div>
