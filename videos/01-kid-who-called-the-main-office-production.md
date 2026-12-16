# 01 - The Kid Who Called the Main Office (production note)

- **Type:** fiction, 86.8 s, 1080x1920 @ 30 fps, 2603 frames.
- **Pipeline:** claude-animated-shorts engine (three.js painted world, ink outlines, depth-of-field, gliding cameras, music bed + synthesized SFX). Run through the odd-rick-short `kit/`. Only Odd Rick and the OddStories4U watermark come from the old cartoon-shorts-studio look.
- **Voice:** 3 Fish Audio takes (parts 1-3 of `scripts/01-...-voiceover.md`) concatenated, word timings from faster-whisper base.en.
- **Project:** `work/main-office-3d/` (`web/story.js` shots/cameras/actors, `web/world_block.js` sets, `web/spaint.js` textures + the classroom VoIP phone face, `web/school.js` Odd Rick + kids + props + FX, `audio.py` cues).

## Cast
- Odd Rick = the principal (green suit, clipboard, radio). Jayden (orange hoodie), Marcus (blue), secretary (purple dress, bun), classmates.

## Sets
- Science room 114 (lab benches, periodic table, wall phone on the blue door frame next to the black cabinet, from the user's photo: top key says MAIN OFFICE).
- Main office (desk phone with INCOMING / TRACING / ROOM 114 SCIENCE screen), hallway with lockers + bell, social-studies room.

## Shots
hook, class, phone, look, dont, press (spam), office (RING!), coffee, radio, trace, hall (bell), door, walkin, speech, silence, hand (Marcus stands), point, jshock (sting), writeup, award (sparkles), end.

## Sound
Sneaky Am-Dm-E-Am pluck/brass loop at 112 BPM, cut on "Dead silence", drone under the snitch, happy C-F-G-C loop from the award. SFX: key clicks/beeps, desk-phone ring bursts, coffee splash, school bell, door creak + thud, paper, sting, sparkle. Music -6 dB vs voice, SFX -9.6 dB.
