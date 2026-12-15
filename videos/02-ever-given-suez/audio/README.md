# Ever Given soundtrack
`suez_audio.py` builds the original score + SFX (own numpy synthesis) and mixes them under `voice/voice_tight.wav`.
Needs the cartoon-3d-short audio kit next to it: `cp ~/.claude/skills/cartoon-3d-short/templates/audio/{dsp,instruments,sfx_gen}.py .`
Run: `python suez_audio.py <outdir>` -> mix.wav (48 kHz, 108.333 s = 3250 frames), music.wav, sfx.wav.
