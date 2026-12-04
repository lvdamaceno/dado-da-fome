<div align="center">

# 🎲 Dado da Fome

**Sem ideia do que comer? Gire o dado e deixe a sorte decidir.**
Serve para pedir em qualquer lugar: delivery, restaurante, a padaria da esquina ou a geladeira de casa.

[**▶ Jogar agora**](https://lvdamaceno.github.io/dado-da-fome/)

![HTML](https://img.shields.io/badge/HTML-5-e34f26?style=flat-square)
![CSS](https://img.shields.io/badge/CSS-3D-1572b6?style=flat-square)
![JavaScript](https://img.shields.io/badge/JavaScript-puro-f7df1e?style=flat-square&labelColor=222)
![PWA](https://img.shields.io/badge/PWA-instal%C3%A1vel-5a0fc8?style=flat-square)
![Dependências](https://img.shields.io/badge/depend%C3%AAncias-0-2ea44f?style=flat-square)

<img src="docs/dado.png" alt="Dado 3D de 20 faces com tipos de comida" width="720">

</div>

---

## ✨ O que é

Escolher o que comer entre milhares de opções é cansativo. O **Dado da Fome** resolve isso com um dado 3D onde cada face é um tipo de comida (árabe, churrasco, japonês, pizza, marmita...). Clique, o dado é arremessado, gira, quica e para numa face. Pronto: hoje é dia de aquilo.

E o dado **se adapta às suas opções**: de 2 a 100 lados.

<div align="center">
<img src="docs/moeda.png" alt="Com 2 opções o dado vira uma moeda" width="360">
<img src="docs/sete-lados.png" alt="Dado com 7 lados" width="360">
</div>

## 🎮 Como usar

| Ação | O que acontece |
|---|---|
| **Clique / toque** no dado | Arremessa e sorteia |
| **Clique e arraste** | Gira o dado com a mão para ver todas as faces (tem inércia) |
| `Espaço` ou `Enter` | Sorteia pelo teclado |
| Botão **☰** (canto superior direito) | Lista todas as opções do dado |
| Botão **GitHub** | Abre este repositório |
| `Esc` | Fecha a lista ou o resultado |

## 🛠️ Onde mudar as opções do dado

**Tudo fica no arquivo [`config.json`](config.json)**, na lista `opcoes`. Cada item é um lado do dado: basta editar, adicionar ou remover linhas.

```json
{
  "opcoes": [
    { "nome": "Pizza",   "emoji": "🍕" },
    { "nome": "Japonês", "emoji": "🍣" },
    { "nome": "Marmita", "emoji": "🍛" }
  ],
  "duracaoGiro": 4200
}
```

O formato do dado muda sozinho conforme a quantidade de itens:

| Opções | Formato |
|---|---|
| **2** | 🪙 Moeda (cara ou coroa) |
| **3** | Prisma triangular (3 lados que rolam) |
| **4, 6, 8, 12, 20** | Dados clássicos (tetraedro, cubo, octaedro, dodecaedro, icosaedro) |
| **5, 7, 9, 10... até 100** | Poliedro com faces distribuídas por igual |
| **menos de 2** | Não existe sorteio: o app avisa que faltam opções |
| **mais de 100** | Só as 100 primeiras são usadas |

Outras configurações no mesmo arquivo:

| Campo | Para que serve |
|---|---|
| `duracaoGiro` | Duração do giro, em milissegundos |
| `naoRepetirUltima` | `true` (padrão): nunca sai a mesma opção duas vezes seguidas. `false`: sorteio puro. Com 2 opções (moeda) é ignorado |
| `repositorio` | Link do botão do GitHub (deixe `""` para esconder o botão) |
| `apoio` | Botão "Me paga uma marmita" (veja abaixo) |

> 💡 O sorteio é uniforme: toda opção tem a mesma chance, independentemente do formato do dado. Por padrão a opção que acabou de sair fica de fora do próximo giro (`naoRepetirUltima`).

## 🍛 Botão "Me paga uma marmita"

Em `config.json`, no bloco `apoio`, preencha **uma ou as duas** formas de receber:

```json
"apoio": {
  "titulo": "Gostou? Me paga uma marmita! 🍛",
  "texto": "O dado é de graça, mas a fome do programador não é.",
  "botao": "Me paga uma marmita",
  "pix": "sua-chave-pix-aqui",
  "link": "https://link-da-sua-plataforma-de-apoio"
}
```

- `pix`: aparece com um botão de copiar.
- `link`: botão que abre sua página em uma plataforma de apoio (Apoia.se, Buy Me a Coffee, Ko-fi, GitHub Sponsors...).
- Se os dois estiverem vazios, o botão some da tela.

## 🧩 Destaques

- **Dado 3D de verdade**: montado só com CSS 3D, sem WebGL nem bibliotecas.
- **Animação fluida a 60 fps**: rotação por quaternions, arremesso com quiques, sombra dinâmica e iluminação calculada por face em tempo real.
- **Resultado com festa**: a face sorteada brilha, há uma onda de choque, confete e uma tela de resultado animada.
- **Visual de pedra escura**: textura procedural gerada com SVG, com inscrições em branco e emojis coloridos.
- **PWA instalável**: funciona offline e pode ser instalado na tela inicial do celular ou do computador.
- **Zero dependências, zero build, zero banco de dados**: HTML, CSS e JavaScript puro.
- **Responsivo**: funciona no desktop e no celular, com toque e arrastar.

## 🚀 Rodando localmente

As opções são lidas do `config.json`, então o navegador precisa abrir o projeto por um servidor (abrir o `index.html` com duplo clique não carrega o arquivo). Sem instalar nada:

```bash
git clone https://github.com/lvdamaceno/dado-da-fome.git
cd dado-da-fome
python3 -m http.server 8000
# abra http://localhost:8000
```

## 🌐 Publicando o seu

1. Faça um fork deste repositório e edite o `config.json`.
2. Em **Settings → Pages**, escolha **Deploy from a branch**, branch `main`, pasta `/ (root)`.
3. Em um minuto o site estará em `https://SEU-USUARIO.github.io/dado-da-fome/`.

## 📁 Estrutura

```
├── index.html             estrutura da página
├── style.css              visual, materiais e animações
├── config.json            ⭐ opções do dado (edite aqui)
├── app.js                 geometria do dado, física do giro, arrastar, confete
├── manifest.webmanifest   dados do app instalável (PWA)
├── sw.js                  service worker (modo offline)
├── icons/                 ícones, favicon e imagem de compartilhamento
└── docs/                  imagens deste README
```

---

<div align="center">
Feito com fome por <a href="https://github.com/lvdamaceno">@lvdamaceno</a> 🍽️
</div>
