# English Helper - Logseq Plugin

A Logseq plugin for English language learning. Look up words, translate sentences, analyze grammar, and build vocabulary — all without leaving your notes.

## Features

- **Word Lookup** — Click on any word to get its English definition, Chinese translation, and IPA pronunciation
- **Sentence Translation** — Translate English blocks to Chinese (EN → ZH)
- **Grammar Analysis** — Get detailed grammar breakdowns in Chinese (sentence structure, tense, clauses, parts of speech)
- **Text-to-Speech** — Hear the pronunciation of words and sentences via OpenAI TTS
- **Vocabulary Tracking** — Automatically records every word you look up with frequency count, definitions, and sentence context
- **Word List Export** — Export your vocabulary as a Markdown list sorted by lookup frequency
- **Offline Dictionary** — Bundled dictionary (~3000 common English words) works without internet
- **Multiple Providers** — Google Translate (free), Microsoft Translator (free), OpenAI ChatGPT, or offline-only

## Install

### Build from source

```bash
git clone https://github.com/GoodeSam/logseq-plugin.git
cd logseq-plugin
npm install
npm run build
```

### Load in Logseq

1. Open Logseq → **Settings** → **Advanced** → enable **Developer mode**
2. Click the **Plugins** icon (puzzle piece) in the top toolbar
3. Click **Load unpacked plugin**
4. Select the `logseq-plugin` folder

## Setup

Open **Plugins** → find **English Helper** → click the gear icon:

| Setting | Description |
|---------|-------------|
| **Translation Provider** | `google` (free), `microsoft` (free), `chatgpt` (needs API key), `offline` |
| **OpenAI API Key** | Required for ChatGPT translation, grammar analysis, and TTS pronunciation |
| **OpenAI Model** | `gpt-4o-mini` (cheapest), `gpt-4o`, or `gpt-4-turbo` |

> Google and Microsoft work without an API key. Choose `offline` for fully offline use with the bundled dictionary.

## Usage

### Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd+Shift+D` (Mac) / `Ctrl+Shift+D` (Win) | Look up the word at cursor |
| `Cmd+Shift+T` / `Ctrl+Shift+T` | Translate current block to Chinese |
| `Cmd+Shift+G` / `Ctrl+Shift+G` | Analyze grammar of current block |
| `Cmd+Shift+W` / `Ctrl+Shift+W` | Export word list |

### Slash Commands

Type `/` in any block and select:

- `/Lookup Word` — Look up the word at cursor
- `/Translate to Chinese` — Translate current block
- `/Analyze Grammar` — Grammar analysis (requires OpenAI API key)
- `/Export Word List` — Insert your vocabulary list

### Word Lookup

1. Type or paste an English sentence into a block:
   > The resilient team overcame every obstacle.
2. Place your cursor on a word (e.g., `resilient`)
3. Press `Cmd+Shift+D`
4. A child block appears with the definition, and the word is pronounced:

```
📖 **resilient**
🇬🇧 (adj.) able to recover quickly from difficulties
🇨🇳 有弹性的，适应力强的
🔊 /rɪˈzɪliənt/
```

### Translation

1. Place cursor on an English block
2. Press `Cmd+Shift+T`
3. Chinese translation appears as a child block:

```
🌐 这个坚韧的团队克服了每一个障碍。
```

The original English is also read aloud via TTS (if API key is set).

### Grammar Analysis

1. Place cursor on an English sentence
2. Press `Cmd+Shift+G`
3. A detailed analysis appears covering:
   - **句子结构** — Subject, Verb, Object pattern
   - **时态与语态** — Tense and voice
   - **从句分析** — Subordinate clauses
   - **关键词性** — Parts of speech for key words
   - **难点解析** — Tricky grammar points and common mistakes

### Word List

Every word you look up is automatically saved. Press `Cmd+Shift+W` to export:

```markdown
- **resilient** /rɪˈzɪliənt/ (×3)
  (adj.) able to recover quickly from difficulties
  有弹性的，适应力强的
  > The resilient team overcame every obstacle.
```

Words are sorted by lookup frequency. Sentence contexts are preserved.

## Development

### Run tests

```bash
npm test            # single run (112 tests)
npm run test:watch  # watch mode
```

### Project structure

```
src/
├── main.js          # Plugin entry — registers slash commands + shortcuts
├── shortcuts.js     # Keyboard shortcut definitions and registration
├── commands.js      # Command handlers (pure logic, no Logseq dependency)
├── storage.js       # Settings persistence (localStorage/sessionStorage)
├── translation.js   # Multi-provider translation dispatch
├── dictionary.js    # Offline dictionary (Map-based O(1) lookup)
├── grammar.js       # Grammar analysis via OpenAI
├── tts.js           # Text-to-speech via OpenAI TTS API
├── wordlist.js      # Vocabulary tracking with frequency and contexts
├── parse-result.js  # EN/CN/PRON result parser
└── word-input.js    # Word extraction from block content + cursor position

tests/
├── setup.js              # WebStorage polyfill for Node 22+
├── storage.test.js       # 11 tests
├── dictionary.test.js    # 10 tests
├── translation.test.js   # 10 tests
├── wordlist.test.js      # 12 tests
├── grammar.test.js       #  6 tests
├── parse-result.test.js  #  7 tests
├── commands.test.js      # 18 tests
├── shortcuts.test.js     # 10 tests
├── tts.test.js           #  8 tests
└── word-input.test.js    # 23 tests (incl. cursor-based extraction)
```

### Tech stack

- **Vite** — build (IIFE bundle) + dev server
- **Vitest** — test runner with happy-dom environment
- **@logseq/libs** — Logseq plugin API
- **Vanilla JS** — ES modules, no framework

## License

MIT
