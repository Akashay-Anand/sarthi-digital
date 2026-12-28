# Sarthi Digital

A voice partner on your computer screen that helps you in your own language.

Sarthi is for elders and first-time computer users. Instead of asking a stranger to "do it on the computer", they can ask Sarthi.

## What it will do

- **Protect:** warn you aloud when something looks like a scam
- **Help:** finish everyday tasks, and act only after you say "haan"
- **Guide:** show you where to click, one step at a time

Sarthi will never read or type your passwords, PINs, OTPs or captchas.

## Status

Started on 25 December 2026 for the Sarvam Year-End Hackathon. Right now, Sarthi is a small window that stays on top of your screen. Hold the button, ask a question, and it answers aloud. It can also check your screen for scams when you ask, fill in a practice form as you talk, explain a letter in simple words, and show you where to click. If a screen sharing app like AnyDesk is open beside a bank page, it warns you without being asked.

- [Watch the 21 second demo](https://youtu.be/g0-0KEGTq9Y)
- [Visit the website](https://sarthi-digital.pages.dev)

## Try it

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
