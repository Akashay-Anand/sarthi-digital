# Sarthi Digital

A voice partner on your computer screen that helps you in your own language.

Sarthi is for elders and first-time computer users. Instead of asking a stranger to "do it on the computer", they can ask Sarthi.

## What it will do

- **Protect:** warn you aloud when something looks like a scam
- **Help:** finish everyday tasks, and act only after you say "haan"
- **Guide:** show you where to click, one step at a time

Sarthi will never read or type your passwords, PINs, OTPs or captchas.

## Status

Just started, on 25 December 2026, for the Sarvam Year-End Hackathon. So far, you can ask Sarthi a question in a recording and get a spoken answer.

## Try it

You need Node.js 20.6 or newer and a [Sarvam API key](https://docs.sarvam.ai).

1. Copy `.env.example` to `.env` and add your key.
2. Run `npm run hello`.
3. Play `output/hello.wav`.
4. Run `npm run listen` to turn that audio back into text. To use your own recording of up to 30 seconds, run `npm run listen -- path/to/file.wav`.
5. Record a question and run `npm run talk -- path/to/file.wav`. The answer is saved in `output/reply.wav`.
