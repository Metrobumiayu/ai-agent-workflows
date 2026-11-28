# Produce serialized short videos

## Write a storyboard another agent can execute

- Split each episode into 18 clips of 10 seconds for a 180 second episode and group the clips into 3 parts of 6 clips.

- Give every clip its own row with clip number, scene, visual action, speaker and exact dialog.

- Lock every character to a tested voice ID and speed in the storyboard and never use a voice description in place of an ID.

- Keep dialog out of the video prompt and generate speech separately because dialog inside a video prompt does not produce reliable speech.

- Preserve every dialog line word for word and fill every speaker list before you build because an empty speaker list leaves a character voiceless.

- Add a mixing rule for dialog free clips so silence, music and effects have a stated treatment in every clip.

- Record the character look, clothing colours and props in the storyboard and check each built clip against that record because face and costume drift across clips.

## Build speech first in small batches

- Generate speech before video and use the finished speech timing to shape each clip.

- Work in batches of at most 6 clips per message and keep the batch number and clip numbers with the files you produce.

- Test each locked voice and speed with a short render before a full episode because a wrong speed can change a word.

- Fix a speech overrun with ffmpeg atempo instead of cutting words when the speech speed setting does not behave linearly.

- Use the clips native audio for AI video and never dub new speech over it because dubbing makes lips race the voice.

- Keep a photo subject face exactly like the original photo in every AI video made from that photo.

## Assemble and verify each part

- Assemble each part from its 6 clips with ffmpeg and keep the part files separate until all 3 parts verify.

- Check every finished part for duration and decode status before you report it done.

- Report honest caveats with the finished video such as a drifting face, a prop that is not visible or a character shown in the wrong place.

- Ask the user whether to upload the finished episode or build the next one first when both are live options and do not upload to a channel the user did not name.

## Stop cleanly on the daily video budget and resume

- Count the clips you used in the day and record the next clip number when you stop.

- Stop at once on a daily budget error with a do not retry message and do not retry that day.

- Resume after the reset from the recorded next clip and never rebuild clips that already finished.

- Never state a daily clip quota number because the published number is not known and the count you observed is only that day count.

## Available connectors

- Use `muse.connector_search` to find other connectors and `muse.skill_search` to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with [Custom Connectors and MCPs](/opt/muse/skills/custom-connector-setup/SKILL.md), or build a custom connector.

## Alternatives for better results

- Build one proof episode from the storyboard alone before a full series because a proof build surfaces empty speaker lists and missing mixing rules early.

- Offer a short progress note during long builds and uploads because waiting without news reads as silence.

- Keep the series bible in one document with locked voices, clip math and copy paste commands so another agent can continue the same series.
