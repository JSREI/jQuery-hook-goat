[简体中文](README.md) | English

# jQuery Hook Goat 🎯

> A hands-on playground for JavaScript reverse-engineering, built around real-world jQuery encryption patterns.

## ✨ About

jQuery Hook Goat is an open-source project focused on JavaScript reverse engineering. It ships a series of challenges based on how jQuery is used (and misused) in real applications, to help reverse engineers and security researchers sharpen their skills.

## 🌟 Highlights

- 🚀 **Realistic scenarios** — typical jQuery encryption patterns found in production sites
- 🔍 **Dynamic hooking** — trace handler call sites and watch parameters live with [jQuery Hook](https://github.com/JSREI/jQuery-hook)
- 📚 **Progressive path** — from basic parameter signing to complex logic and hook blind spots
- 🛠️ **Zero setup** — open the site in a browser and start
- 🤖 **Automated regression** — every challenge carries machine-readable actions and assertions; any language can run the full suite (see [cases.json](cases.json))

## 🚀 Live site

This site is deployed with GitHub Pages: [https://jsrei.github.io/jQuery-hook-goat/](https://jsrei.github.io/jQuery-hook-goat/)

## 🎯 Challenges

<!-- CASE_TABLE_START -->
| Challenge | Difficulty | Goal | Skills | Writeup |
| --- | --- | --- | --- | --- |
| [Form Submit Signature](https://jsrei.github.io/jQuery-hook-goat/form-submit-sign/form-submit-sign.html) | ⭐️ | Recover how the hidden `sign` parameter is generated | jQuery event triage, hidden parameters, dynamic hooking | [English](form-submit-sign/README_en.md) · [中文](form-submit-sign/README.md) |
| [Keyboard Shortcut Login](https://jsrei.github.io/jQuery-hook-goat/keyboard-shortcut/keyboard-shortcut.html) | ⭐️ | Work out how the `digest` parameter is computed when Enter is pressed | keydown events, non-click triggers, attribute inspection | [English](keyboard-shortcut/README_en.md) · [中文](keyboard-shortcut/README.md) |
| [Delegated Event Signature](https://jsrei.github.io/jQuery-hook-goat/delegated-event/delegated-event.html) | ⭐️⭐️ | Recover the `token` logic behind list-item clicks | event delegation, delegate / on(selector), parent container lookup | [English](delegated-event/README_en.md) · [中文](delegated-event/README.md) |
| [Namespaced Event Signature](https://jsrei.github.io/jQuery-hook-goat/namespaced-event/namespaced-event.html) | ⭐️⭐️ | Recover the `sign` algorithm and explain the two click attributes | event namespaces, event.namespace, multiple handlers | [English](namespaced-event/README_en.md) · [中文](namespaced-event/README.md) |
| [Global Ajax Header Signature](https://jsrei.github.io/jQuery-hook-goat/ajax-signature/ajax-signature.html) | ⭐️⭐️⭐️ | Recover how the `X-Sign` request header is produced | $.ajaxSetup, beforeSend, request header signing | [English](ajax-signature/README_en.md) · [中文](ajax-signature/README.md) |
| [Object-Form Binding Blind Spot](https://jsrei.github.io/jQuery-hook-goat/object-form-event/object-form-event.html) | ⭐️⭐️⭐️ | Find the `check` logic even though the hook marks nothing | on({...}) binding, hook blind spot, breakpoints & source search | [English](object-form-event/README_en.md) · [中文](object-form-event/README.md) |
| [Response Decryption](https://jsrei.github.io/jQuery-hook-goat/aes-decrypt/aes-decrypt.html) | ⭐️⭐️ | Recover the AES key/IV and decrypt the October 1 row amount | ajax success callback, AES-CBC decryption, key/IV discovery | [English](aes-decrypt/README_en.md) · [中文](aes-decrypt/README.md) |
| [Select Change Signature](https://jsrei.github.io/jQuery-hook-goat/change-event-sign/change-event-sign.html) | ⭐️ | Recover `tok`, which also mixes in the transfer quantity | change events, form controls, decoy handlers | [English](change-event-sign/README_en.md) · [中文](change-event-sign/README.md) |
| [Live Input Signature](https://jsrei.github.io/jQuery-hook-goat/input-value-sign/input-value-sign.html) | ⭐️ | Recover `fp` and explain why it depends on the password field | input events, live pre-check, cross-field reads | [English](input-value-sign/README_en.md) · [中文](input-value-sign/README.md) |
| [Drag Signature](https://jsrei.github.io/jQuery-hook-goat/mousedown-drag-sign/mousedown-drag-sign.html) | ⭐️⭐️ | Recover `dragTok` and how the pointer Y coordinate participates | mousedown events, event object values, delegated click decoys | [English](mousedown-drag-sign/README_en.md) · [中文](mousedown-drag-sign/README.md) |
| [Double-click Confirmation](https://jsrei.github.io/jQuery-hook-goat/dblclick-verify/dblclick-verify.html) | ⭐️ | Recover `conf` and explain why a single click sends nothing | dblclick events, click decoys, shorthand methods | [English](dblclick-verify/README_en.md) · [中文](dblclick-verify/README.md) |
| [Native Listener Blind Spot](https://jsrei.github.io/jQuery-hook-goat/native-listener-sign/native-listener-sign.html) | ⭐️⭐️ | Find the real source of `sig` when the hook points the wrong way | addEventListener, hook coverage limits, listener panel / XHR breakpoints | [English](native-listener-sign/README_en.md) · [中文](native-listener-sign/README.md) |
| [Batch Selection Signature](https://jsrei.github.io/jQuery-hook-goat/each-collect-sign/each-collect-sign.html) | ⭐️⭐️ | Recover the aggregate string format and the `sum` algorithm | each iteration, data-flow tracing, :checked selector | [English](each-collect-sign/README_en.md) · [中文](each-collect-sign/README.md) |
| [Global Ajax Body Signature](https://jsrei.github.io/jQuery-hook-goat/global-ajax-sign/global-ajax-sign.html) | ⭐️⭐️⭐️ | Find where `sign` is injected and how it is computed | $.ajaxPrefilter, global request interception, call-stack tracing | [English](global-ajax-sign/README_en.md) · [中文](global-ajax-sign/README.md) |
| [Trigger Chain Signature](https://jsrei.github.io/jQuery-hook-goat/trigger-chain-sign/trigger-chain-sign.html) | ⭐️⭐️ | Recover `chain` and which button actually sends the request | trigger forwarding, hidden buttons, callback chains | [English](trigger-chain-sign/README_en.md) · [中文](trigger-chain-sign/README.md) |
| [Delegated Submit Signature](https://jsrei.github.io/jQuery-hook-goat/submit-delegate-sign/submit-delegate-sign.html) | ⭐️⭐️ | Recover `sign` and explain why the form has no event attribute | submit delegation, dynamic forms, container-level hooking | [English](submit-delegate-sign/README_en.md) · [中文](submit-delegate-sign/README.md) |
| [One-time Token](https://jsrei.github.io/jQuery-hook-goat/one-time-token/one-time-token.html) | ⭐️⭐️ | Find `ott` and explain why a second click sends nothing | one-time binding, off unbinding, hook blind spot | [English](one-time-token/README_en.md) · [中文](one-time-token/README.md) |
| [Debounced Search Signature](https://jsrei.github.io/jQuery-hook-goat/keyup-debounce-sign/keyup-debounce-sign.html) | ⭐️⭐️ | Recover `q` and explain how the debounce affects debugging | keyup events, debounce, timer breakpoints | [English](keyup-debounce-sign/README_en.md) · [中文](keyup-debounce-sign/README.md) |
| [Shared Handler Blind Spot](https://jsrei.github.io/jQuery-hook-goat/multi-space-event/multi-space-event.html) | ⭐️⭐️⭐️ | Recover `code` even though the blur branch is never marked | space-separated events, shared callbacks, Hook 0.4 cache defect | [English](multi-space-event/README_en.md) · [中文](multi-space-event/README.md) |
| [Context Menu Signature](https://jsrei.github.io/jQuery-hook-goat/contextmenu-sign/contextmenu-sign.html) | ⭐️⭐️ | Recover `ctx` and explain why a left click sends nothing | contextmenu events, right-click trigger, preventDefault decoy | [English](contextmenu-sign/README_en.md) · [中文](contextmenu-sign/README.md) |
| [Blur Auto-validation](https://jsrei.github.io/jQuery-hook-goat/blur-auto-validate/blur-auto-validate.html) | ⭐️ | Recover `h` and explain how to trigger blur | blur events, button-less interaction, multi-element decoys | [English](blur-auto-validate/README_en.md) · [中文](blur-auto-validate/README.md) |
| [JSON Body Signature](https://jsrei.github.io/jQuery-hook-goat/json-body-sign/json-body-sign.html) | ⭐️⭐️ | Recover the exact link between `sign` and the JSON string | JSON body, contentType, serialization order | [English](json-body-sign/README_en.md) · [中文](json-body-sign/README.md) |
| [Hover Preview Signature](https://jsrei.github.io/jQuery-hook-goat/hover-preview-sign/hover-preview-sign.html) | ⭐️ | Recover `pv` and explain the click-free trigger | mouseenter hover, click-free triggers, pointer position | [English](hover-preview-sign/README_en.md) · [中文](hover-preview-sign/README.md) |
| [Custom Event Signature](https://jsrei.github.io/jQuery-hook-goat/custom-event-sign/custom-event-sign.html) | ⭐️⭐️⭐️ | Recover `sig` and explain the document-level listen chain | custom events, document-level blind spot, global-variable lookup | [English](custom-event-sign/README_en.md) · [中文](custom-event-sign/README.md) |
<!-- CASE_TABLE_END -->

Difficulty runs from ⭐️ to ⭐️⭐️⭐️. Challenges labelled as blind spots deliberately expose gaps in Hook 0.4 coverage (`on({...})`, `.one()`, native listeners, shared callbacks, `$(document)` listeners) and require breakpoints or global search to solve. See [WRITEUPS.md](WRITEUPS.md) for the full learning path.

## 🚀 Getting Started

### Online

Visit [jQuery Hook Goat](https://jsrei.github.io/jQuery-hook-goat/) — it is served straight from GitHub Pages.

### Local

```bash
# Clone the repository
git clone https://github.com/JSREI/jQuery-hook-goat.git

# Enter the project
cd jQuery-hook-goat

# Serve with any static server (Python example)
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## 🛠️ Project Layout

```
jQuery-hook-goat/
├── index.html                    # Landing page (challenge cards generated by the builder)
├── WRITEUPS.md                   # Writeup index
├── cases.json                    # Machine-readable challenge index
├── assets/
│   ├── css/case.css              # Shared challenge styles
│   └── libs/                     # Local jQuery / CryptoJS (works offline)
├── docs/HOOK-COVERAGE.md         # Generated hook-coverage matrix
├── tools/                        # Build and verification tooling (Node.js)
│   ├── build.mjs                 # Obfuscate + noise + render pages, docs tables
│   ├── verify.mjs                # Real-browser verification with the official hook
│   ├── probe-hook.mjs            # Behavioural assertions on the hook itself
│   ├── export-index.mjs          # Emit cases.json
│   ├── coverage-matrix.mjs       # Emit docs/HOOK-COVERAGE.md
│   ├── drive-all.mjs             # Minimal external driver example
│   └── hooks/                    # Official jQuery Hook script injected at verify time
├── <slug>/                       # One directory per challenge
│   ├── case.json                 # Metadata + verification steps
│   ├── src/<slug>.tpl.html       # Page template
│   ├── src/logic.js              # Real logic (obfuscated at build time)
│   ├── README.md / README_en.md  # Writeups
│   └── <slug>.html               # Built artifact (committed for Pages)
└── README.md / README_en.md
```

## 🔧 Development

### Adding a challenge

1. Copy an existing challenge directory (e.g. `change-event-sign/`) as a template;
2. Update `case.json`: `slug`, `title`, `difficulty`, `summary`, `goal`, `skills`, `verify`;
3. Write `src/logic.js` (the real logic) and `src/<slug>.tpl.html` (the page);
4. Fill in verification actions and assertions in `verify`;
5. Build and verify:

```bash
cd tools
npm install                # first time
node build.mjs             # obfuscate, add noise, render page, sync docs tables
node verify.mjs --lint     # schema check + real browser + official hook
node export-index.mjs      # refresh cases.json
node coverage-matrix.mjs   # refresh docs/HOOK-COVERAGE.md
```

Commit the generated `<slug>.html`, `cases.json` and `docs/HOOK-COVERAGE.md` along with the source.

### Automated regression

Three layers make external regression easy:

1. **Actions and assertions are data** — `case.json` `verify` is pure data, independent of Node;
2. **`cases.json` contract** — `node tools/export-index.mjs` exports every challenge, step and a `hookExpectation` (`marked` / `blind` / `none`), consumable by Python / Go / custom CDP drivers;
3. **Machine-readable report** — `node tools/verify.mjs --json --report tools/reports/verify-report.json`; CI checks `jq '.summary'`.

`tools/drive-all.mjs` is a minimal external driver that only consumes `cases.json`. `tools/probe-hook.mjs` separately asserts that the injected hook still behaves as expected, so a hook upgrade cannot silently invalidate challenge conclusions.

CI (`.github/workflows/verify.yml`) runs on every push / PR: case.json lint → artifact reproducibility → `cases.json` freshness → hook probe → full browser verification, and uploads the JSON report.

## 🤝 Contributing

Contributions of any kind are welcome:

- Propose a new challenge
- Improve existing writeups
- Fix bugs
- Share analysis and solutions

### Workflow

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📜 License

MIT License — see [LICENSE](LICENSE).

## 📞 Contact

- 💬 Telegram group: [@jsreijsrei](https://t.me/jsreijsrei)
- 📧 Email: [cc11001100@qq.com](mailto:cc11001100@qq.com)
- 🐛 Issues: [GitHub Issues](https://github.com/JSREI/jQuery-hook-goat/issues)

## 👥 Community

### WeChat group

<img src="https://cdn.jsdelivr.net/gh/JSREI/.github/profile/README.assets/image-20241016230653669.png" width="200" alt="WeChat group">

If the QR code expires, add the maintainer on WeChat and ask to join:

<img src="https://cdn.jsdelivr.net/gh/JSREI/.github/profile/README.assets/image-20231030132026541-7614065.png" width="200" alt="Maintainer WeChat">

### Telegram

[Join here](https://t.me/jsreijsrei) or scan:

<img src="https://cdn.jsdelivr.net/gh/JSREI/.github/profile/README.assets/image-20241016231143315.png" width="200" alt="Telegram QR">

---

> Maintained by the [JSREI](https://github.com/JSREI) team | leveling up JavaScript reverse engineering 🚀
