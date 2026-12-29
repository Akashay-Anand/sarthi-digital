# Sarthi Digital

A voice partner on your computer screen that helps you in your own language.

Sarthi is for elders and first-time computer users. Instead of asking a stranger to "do it on the computer", they can ask Sarthi.

## What it does

- **Answers questions:** hold the button, ask in your own language, and hear the answer
- **Checks for scams:** looks at your screen when you ask, and says aloud if a message is a trap
- **Warns about remote access:** speaks up on its own when an app like AnyDesk is open beside a bank page
- **Shows where to click:** puts a red ring around the next button, one step at a time
- **Explains letters:** reads a photo or PDF and says what to do and by when
- **Fills in a form as you talk:** a practice form for now, and only after you say "haan"

Sarthi will never read or type your passwords, PINs, OTPs or captchas.

Built from 25 to 29 December 2026 for the Sarvam Year-End Hackathon.

- [Watch the 21 second demo](https://youtu.be/g0-0KEGTq9Y)
- [Visit the website](https://sarthi-digital.pages.dev)
- [Download for Windows](https://github.com/Akashay-Anand/sarthi-digital/releases/latest/download/Sarthi-Windows.zip)

## Sarvam products used

| Product | What it does in Sarthi | Code |
| --- | --- | --- |
| Saaras | Turns speech into text and detects the language | `src/listen.js` |
| Bulbul | Speaks every reply | `src/speak.js` |
| Sarvam 105B | Puts replies into simple words | `src/think.js` |
| Prism | Scores scam risk, and checks for a clear "haan" | `src/judge.js` |
| Dictate | Picks form answers out of what you said | `src/dictate.js` |
| Mayura | Translates Sarthi's fixed lines into your language | `src/translate.js` |
| Document AI | Reads letters | `src/read-document.js` |
| Gemma 4 on Sarvam | Reads the screen and finds the next button | `src/see.js` |

## Try it on Windows

1. [Download the zip](https://github.com/Akashay-Anand/sarthi-digital/releases/latest/download/Sarthi-Windows.zip), extract it, and open `Sarthi.exe`.
2. Paste your [Sarvam API key](https://dashboard.sarvam.ai). It is saved encrypted on your computer.
3. Hold the microphone button, speak, then let go.

## Run it from the code

You need Node.js 22.12 or newer and a [Sarvam API key](https://docs.sarvam.ai).

1. Copy `.env.example` to `.env` and add your key.
2. Run `npm install`.
3. Run `npm start`.
4. Hold the microphone button or the space bar, speak, then let go.
5. Open `demo/kyc-message.html`, a made-up scam message, and press "check my screen".

Sarthi looks at your screen only when you press that button, or while "show me where" is on and you speak. The picture goes to Sarvam to be read, and is not saved on your computer. Close anything private first.

To fill in a form by talking, press "fill a form" and answer in your own words. Use made-up details. Sarthi reads your answers back, fills the form only after you say "haan", and never presses Submit. It leaves the Aadhaar number for you to type.

To have a letter explained, press "read a letter" and pick a photo or PDF. Try `demo/pension-letter.png`, a made-up letter. The file goes to Sarvam's Document AI to be read, so use the practice letter rather than a private one while testing.

To be shown where to click, open `demo/pension-site.html`, press "show me where", and say what you want, such as "मुझे पेंशन की पर्ची देखनी है". Sarthi puts a red ring around the next thing to click. You do the clicking, then say "हो गया" for the next step.

To try the remote access alarm without installing AnyDesk, open `demo/bank-page.html` in your browser, then open a text file named `AnyDesk.txt`. Sarthi reads only the names of open windows, and those names stay on your computer.

Without a `.env` file, Sarthi asks for the key the first time and saves it encrypted on your computer. The ⚙ button changes it later.

To make the Windows download, run `npm run dist`. It ends up in `dist/Sarthi-Windows.zip`, with no key inside. Unzip it and open `Sarthi.exe`. The program file is Electron's own, unchanged, because Windows can block a changed one that has no paid certificate.

To test with a recording instead, run `npm run talk -- path/to/file.wav`.
