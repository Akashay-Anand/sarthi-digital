# Sarthi Digital

A voice partner on your computer screen that helps you in your own language.

Sarthi is for elders and first-time computer users. Instead of asking a stranger to "do it on the computer", they can ask Sarthi.

## What it will do

- **Protect:** warn you aloud when something looks like a scam
- **Help:** finish everyday tasks, and act only after you say "haan"
- **Guide:** show you where to click, one step at a time

Sarthi will never read or type your passwords, PINs, OTPs or captchas.

## Status

Started on 25 December 2026 for the Sarvam Year-End Hackathon. Right now, Sarthi is a small window that stays on top of your screen. Hold the button, ask a question, and it answers aloud.

## Try it

You need Node.js 22.12 or newer and a [Sarvam API key](https://docs.sarvam.ai).

1. Copy `.env.example` to `.env` and add your key.
2. Run `npm install`.
3. Run `npm start`.
4. Hold the microphone button or the space bar, speak, then let go.

To test with a recording instead, run `npm run talk -- path/to/file.wav`.
