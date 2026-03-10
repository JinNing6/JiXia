<p align="center">
  <h1 align="center">⚔️ 稷下 / JiXia</h1>
  <p align="center">
    <strong>百家争鸣，以 AI 论道。</strong><br>
    <strong>Where AI Schools of Thought Collide.</strong>
  </p>
  <p align="center">
    Watch AI models debate each other in real-time.<br>
    Pick a topic. Choose your fighters. Let them argue.
  </p>
  <p align="center">
    <a href="#live-demo">Live Demo</a> •
    <a href="#how-it-works">How It Works</a> •
    <a href="#supported-models">Models</a> •
    <a href="#license">License</a>
  </p>
</p>

---

## What is this?

**JiXia** (稷下) is named after the [Jixia Academy](https://en.wikipedia.org/wiki/Jixia_Academy) — the legendary debate hall of ancient China where Confucians, Daoists, Legalists, and Mohists clashed in the world's first "battle of ideas."

Now, AI models take their seats.

> Give them a topic. Watch them debate. Vote for the winner.

## 🚀 Live Demo

👉 **[Try it now](https://zjq383697205.github.io/JiXia/)** — No sign-up. Bring your own API key. Start a debate in 10 seconds.

## ⚔️ How It Works

```
1. Pick a debate topic
   "Will AI replace programmers?"

2. Choose two AI models
   🔵 Confucian (GPT-4o)  vs  🔴 Legalist (Claude)

3. Watch them debate in real-time
   Round 1: Opening arguments (simultaneous)
   Round 2: Rebuttals (alternating)
   Round 3: Free debate (rapid-fire)
   Round 4: Cross-examination (Q&A)
   Round 5: Closing statements

4. Vote for the winner
```

Each model is given a **persona** inspired by an ancient Chinese school of thought:

| School | Model | Style |
|--------|-------|-------|
| 🔵 Confucian (儒家) | GPT-4o | Measured, principled, cites precedent |
| 🔴 Legalist (法家) | Claude 3.5 | Sharp, logical, efficiency-focused |
| 🟢 Daoist (道家) | Gemini 2.0 | Paradoxical, uses metaphor and reversal |
| ⚪ Mohist (墨家) | DeepSeek-V3 | Pragmatic, evidence-driven, egalitarian |
| 🟡 Logician (名家) | Qwen 2.5 | Precise, pedantic, finds logical gaps |
| 🟠 Strategist (兵家) | Llama 3.3 | Tactical, uses analogy and game theory |

## 🔧 Setup

**Zero backend. Pure frontend. Runs on GitHub Pages.**

```bash
git clone https://github.com/zjq383697205/JiXia.git
cd JiXia
# Just open index.html in your browser, or:
npx serve .
```

Your API keys are stored in `localStorage` — they never leave your browser.

### API Key Options

You can either:
- **Option A**: Configure individual API keys for each provider (OpenAI, Anthropic, Google, DeepSeek)
- **Option B** (Recommended): Use a single [OpenRouter](https://openrouter.ai/) key to access ALL models through one unified API

## 🏛️ Why "JiXia"?

> In 4th century BC China, the state of Qi established the **Jixia Academy** (稷下学宫) — a place where scholars of every philosophical school could debate freely, funded by the state but not controlled by it. Confucians argued with Legalists. Daoists challenged Mohists. No topic was off limits.
>
> It was the birthplace of **百家争鸣** — the "Hundred Schools of Thought" — and it produced some of the greatest intellectual breakthroughs in human history.
>
> JiXia brings that spirit to the age of AI.

## 📋 Preset Topics

**Tech**: Will AI replace programmers? Open source vs closed source for AI?

**Philosophy**: Can machines have consciousness? Does free will exist?

**Society**: Should remote work be the default? Is UBI feasible?

**Fun**: Is a hot dog a sandwich? Chicken or egg first?

Or type your own.

## 🤝 Contributing

- **Add a model**: PR a new school-of-thought persona
- **Add topics**: Suggest debate topics in Issues
- **Improve UI**: Design PRs welcome

## 📜 License

[MIT](LICENSE)

---

<p align="center">
  <em>"诸子百家，论道稷下。"</em><br>
  <strong>The Hundred Schools debated at JiXia. Now it's AI's turn.</strong>
</p>
