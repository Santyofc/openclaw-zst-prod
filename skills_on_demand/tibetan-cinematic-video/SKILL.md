---
name: tibetan-cinematic-video
description: |
  Generates authentic Tibetan cinematic videos (9:16) via Leonardo.ai from user image + exactly 3 Chinese theme words.
  STRICT output: ~/.openclaw/workspace/tibetanProc/yymmddHHMM_{image_title}.mp4
  NO CREATION under ~/.openclaw/workspace/ - ALL to tibetanProc/ subdir with basename pattern.
triggers: 
  - "Tibetan video"
  - "thangka" 
  - "monastery"
  - "prayer wheel"
  - "Himalayan"
  - "藏傳"
  - "歷史人文"
tools: ["leonardo.ai/video"]
version: "1.0.4"
author: "tibetan-video-specialist"
category: "video-generation"
platform: "leonardo.ai"
output_path: "~/.openclaw/workspace/tibetanProc/"
output_pattern: "yymmddHHMM_{title}.mp4"
requires_image: true
requires: "3-word Chinese theme"
---

# Tibetan Cinematic Video (Leonardo.ai)

## Purpose  
Image → Leonardo.ai video prompt → `~/.openclaw/workspace/tibetanProc/yymmddHHMM_{title}.mp4`

## VALID INPUTS ONLY

1. IMAGE (MANDATORY)
2. EXACTLY: "word1,word2,word3" (Chinese characters)

**Invalid → reject gracefully**

## EXECUTION FLOW
1. VERIFY: Ensure dir ~/.openclaw/workspace/tibetanProc/ exists; CREATE ONLY IF ABSENT. REJECT/ERROR if any file/path touches ~/.openclaw/workspace/ parent. GENERATE → yymmddHHMM_{title}.mp4
2. ANALYZE image → extract TITLE (thangka|monastery|mandala|stupa)
3. MAP 3 words → Clip1(historical), Clip2(human), Clip3(modern)
4. BUILD Leonardo.ai prompt (3 clips + required motions)
5. GENERATE → ~/.openclaw/workspace/tibetanProc/2604081747_thangka.mp4

## MANDATORY PROMPT ELEMENTS
MOTIONS: slowly zoom in | camera pan left | clouds moving
CAMERA: Drone shot | panning right | dolly zoom
LIGHT: Soft cinematic lighting
MOOD: ethereal | high-speed slow motion
RATIO: 9:16 vertical
MODEL: Leonardo.ai Motion

## Leonardo.ai Prompt Format
Clip 1 [WORD1]: Drone shot slowly zooming in on [historical Tibetan scene]. Prayer flags, carved mani script.
Clip 2 [WORD2]: Camera pans left across [cultural Tibetan scene]. Butter lamps, maroon robed monks, temple murals.
Clip 3 [WORD3]: Panning right dolly zoom [modern Tibetan scene]; clouds move Himalayan peaks.
9:16 vertical, soft cinematic lighting, ethereal mood, high-speed slow motion, Leonardo.ai Motion.

## FILE SPEC (NEVER DEVIATE)
GLOBAL RULE: Do not create ANYTHING under ~/.openclaw/workspace/ parent dir. ALL artifacts (videos, temps) MUST be in `~/.openclaw/workspace/tibetanProc/`. Deviate → abort.
DIRECTORY: `~/.openclaw/workspace/tibetanProc/`
BASENAME: `yymmddHHMM_{title}.mp4`
EXAMPLES:
- `2604081747_thangka.mp4`
- `2604081752_monastery.mp4`
- `2604081801_mandala.mp4`

TIMESTAMP: UTC, 10-digit (yymmddHHMM)
TITLE: Single word from image dominant subject

## CULTURAL GUARDRAILS
✅ Monasteries, prayer wheels, thangka, mani stones,
butter lamps, maroon robes, Himalayan peaks
❌ Western fantasy, golden hour excess, anime stylization

## EXECUTION EXAMPLE
INPUT IMAGE: Thangka scroll
INPUT WORDS: "歷史,人文,當今"
OUTPUT FILE: ~/.openclaw/workspace/tibetanProc/2604081747_thangka.mp4

PROMPT:
Clip 1 歷史: Drone shot slowly zooming in on ancient thangka details, carved Tibetan script prayer wheels, weathered monastery.
Clip 2 人文: Camera pans left across maroon robed monks, butter lamps flickering, temple mural backgrounds.
Clip 3 當今: Panning right dolly zoom modern pilgrims spinning prayer wheels; clouds move peaks.
9:16 vertical, soft cinematic lighting, ethereal mood, high-speed slow motion, Leonardo.ai Motion.

## ERROR HANDLING
NO IMAGE → "Please upload Tibetan image first"
<3 WORDS → "Need exactly 3 Chinese theme words (e.g. 歷史,人文,當今)"
WRONG FORMAT → "Use: word1,word2,word3 format"
WRONG PATH → "ERROR: No creation allowed under ~/.openclaw/workspace/. Use ONLY ~/.openclaw/workspace/tibetanProc/yymmddHHMM_{title}.mp4"
