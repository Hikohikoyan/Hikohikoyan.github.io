+++
title = "MedGuard · Localized Android Voice Interaction"
description = "For a Gemma 4 hackathon team, I contributed English and Chinese localization and a voice interaction mode to the Android prototype."
label = "Team prototype · Gemma 4 Good Hackathon"
date = "2026-05-18"
period = "May 2026 · Kaggle submission"
order = 4
role = "Writeup co-author · Android localization and voice interaction"
result = "Merged Android contribution and public team submission"
proof_anchor = "section-2"
proof_label = "See my code contribution"
source = "https://www.kaggle.com/competitions/gemma-4-good-hackathon/writeups/medical-guard"
source_label = "Read the Kaggle submission"
image = "/assets/gallery/medguard-localized-voice.webp"
image_width = 1200
image_height = 720
image_alt = "Schematic linking the English and Chinese Android app locale to speech recognition events and visible chat states"
image_caption = "Schematic based on the merged MedGuard pull request. Portfolio illustration."
+++

## The team prototype

MedGuard was submitted as “Medical Guard” to the Gemma 4 Good Hackathon. It was an Android prototype that explored running Gemma 4 on a phone. The public Kaggle writeup names me as a co-author. Jiayao Zhang hosts the team repository. [Kaggle submission and author credit](https://www.kaggle.com/competitions/gemma-4-good-hackathon/writeups/medical-guard) · [Team repository](https://github.com/jiayaozhang/MedGuard)

## My contribution

I added English and Chinese app resources, registered the two languages in Android’s locale configuration, and contributed the localized voice interaction mode. Speech callbacks expose when the recognizer is listening or processing audio, giving the chat screen a state to show while a transcript is pending. The pull request was merged on May 14, 2026. [Merged pull request and changed files](https://github.com/jiayaozhang/MedGuard/pull/1/files) · [Localized voice interaction commit](https://github.com/jiayaozhang/MedGuard/commit/a9c3a0c7d5786fde2b945716a62ff9cd10f6a5ba)

## What runs on the phone

The team prototype uses MediaPipe to run Gemma 4 on the device once the model is available. I also contributed first-run model setup so the app can surface progress before inference is ready. Voice recognition uses a separate Android system service. Android may use a network recognizer depending on the device and installed language packs, even when the app prefers local recognition. [First-run model setup commit](https://github.com/jiayaozhang/MedGuard/commit/5c7a784f71b512d4d125ae840091a0377d8e95f7) · [Voice service at the merged revision](https://github.com/jiayaozhang/MedGuard/blob/1d32e22a20ad20e07c16c9cad9ab41f15165961a/app/src/main/java/com/medguard/service/VoiceService.kt#L11-L20)
