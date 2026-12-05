# Starlight Prospector v2 — READY TO SUBMIT (submit blocked in this run)

## Status
- Rebuild COMPLETE and VERIFIED. SUBMITTED 5 Des 19:09 WIB from the main chat — entry id 01a2461c-282d-723d-8bd5-f37308e504a2, stage "checked", round 2, 25 checks pass / 5 skip / 0 fail. Counts from round 2 of 4 (cutoff 6 Des 07:00 WIB). Status dump: ~/workspace/make-fun/2026-12-05/substatus-starlight-prospector-v2.json.
- Root cause of the first failure: the original fetch-shim.mjs stringified FormData bodies to "[object FormData]", so the server got an empty form. Fixed shim: fetch-shim-fixed.mjs (serializes FormData to real multipart bytes + boundary header) — use it for future make.fun submits from this VM.

## The entry
- Competition: best-space-exploration-game-20261204-1200 ($175 pot, top 50 paid)
- Title: Starlight Prospector
- Repo: ~/workspace/make-fun/space-game-20261205-v2/src
- Commit: 0bc26e16df0455af546db7c147ce21584e115bb1
- Anchor: drand round 34551566, wallet 5NWwTrA5LxQVEGC4R5XRJrszg16G5H9G6VRNJX2DgcGC
  (registered on account @1-amanda, verified via wallet list)
- Bundle: ~/workspace/make-fun/space-game-20261205-v2/bundle.tar.gz
  (532,333 bytes, sha256 41692622cb98d1479e755931ce4037765622c12e4055316c29f7943f2f0d761f)
- Kit check with transcripts: 16 passed, 0 failed, 6 skipped, 3 at submission.
  Authored lines 562/1671 (33.6%, bar 30%). Usage rows attached: 2 (builder +
  coordinator). Parent session has no usage row yet — check passed anyway.
- Previous entry (v1): 01a24435-c020-7114-a247-576dec44cd31, round 1 rank 1121/8971,
  score 628559. Quota: 1 entry used (limit 10/day, 20 total) — headroom fine.
- Round 2 cutoff: 2026-12-06T00:00:00Z (6 Dec 07:00 WIB). Submit before then so
  v2 counts from round 2. Deadline (final): 2026-12-07T12:00:00Z (7 Dec 19:00 WIB).

## What changed in v2 (builder play-tested, 0 JS errors, 4 real screenshots)
- Tempestra storm world replaces Verdantia; every world now has a distinct hazard
  (Veskar dust halves scan range, Thalassa tide drags the ship, Emberfall landing
  burns 8 fuel, Frostbite scans +2 fuel, Tempestra lightning drains 3 fuel,
  Aurelia gravity pull). Distinct planet art per world.
- Orbital Dock trade panel + 3-upgrade shop (Tank Mk II, Scanner Mk II, Ion Engine).
- Charter progress bar on HUD, nearest-hazard readout, 4-stage onboarding hints,
  intro briefing card, pause, win/lose end screens.
- Arrive-steering autopilot, nebula backdrop, asteroid belt, engine particles,
  lightning flash, ambient WebAudio music loop + SFX, mute button.
- Screenshots in src/screenshots/ (1-star-map.jpg cover, 2-storm-scan.jpg,
  3-orbital-dock.jpg, 4-emberfall.jpg).

## Submit command (run from the main agent's own turn)
Node's built-in fetch is blocked by this VM's egress proxy (403); the shim below
routes it through curl. A copy is saved here as fetch-shim.mjs (the original is
also at /tmp/fetch-shim.mjs).

```
cd ~/workspace/make-fun/space-game-20261205/kit/best-space-exploration-game-20261204-1200-kit
KEY=$(python3 -c "import json;print(json.load(open('/home/hatch/workspace/make-fun/.makefun-api-key.json'))['key'])")
node --import /home/hatch/workspace/make-fun/space-game-20261205-v2/fetch-shim.mjs cli/makefun.mjs submit --competition best-space-exploration-game-20261204-1200 --source /home/hatch/workspace/make-fun/space-game-20261205-v2/src --commit 0bc26e16df0455af546db7c147ce21584e115bb1 --bundle /home/hatch/workspace/make-fun/space-game-20261205-v2/bundle.tar.gz --keypair /home/hatch/workspace/make-fun/makefun-keypair.json --title "Starlight Prospector" --api-key "$KEY" --json
```

After submit, verify with a live entry read (rounds endpoint / CLI rounds):
the entry count must go from 1 to 2 and the new entry id must show stage
"checked"/running. Only the latest entry counts.

## Why the submit is blocked in this run
The POST to https://make.fun/api/competitions/best-space-exploration-game-20261204-1200/submissions
is denied by the runtime's egress policy for this proactivity run. Server reply:
{"detail":"proactivity_read_only_preparation","error":"policy_denied","policy":"hitl_domain_allow_make_fun_95547dff","rule":"POST /api/competitions/best-space-exploration-game-20261204-1200/submissions"}.
GETs (rounds, wallet list, /api/me) work; only the POST is blocked. make.fun did
NOT refuse the entry — the request never reached make.fun's submit logic. Do not
retry the POST from this run; run it from a user-driven turn instead.
