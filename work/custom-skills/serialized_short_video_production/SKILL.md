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

- Do not start a speech line with a character name such as Volt or Dash because the speech backend can refuse a request whose first sentence starts with that name.

- When a line must name the character at the start, put a short greeting or sound first and keep the caption and the script line word for word.

- Use the clips native audio for AI video and never dub new speech over it because dubbing makes lips race the voice.

- Keep a photo subject face exactly like the original photo in every AI video made from that photo.

- Use the exact source photo file the user sent for a photo video and never substitute an AI generated photo because the user can tell the face apart at once.

- Use the exact source photo as the first frame for a photo based character and keep the character sheet as a second reference because a character sheet alone lets the generator redraw the face in every clip.

- Check the finished frame against the source photo before you report the video done and rebuild when the face shape or features do not match.

- Check a frame near the middle of every photo based clip against the source photo before you send any clip and rebuild a clip whose face does not match instead of sending a clip you checked only for duration and decode.

## Assemble and verify each part

- Assemble each part from its 6 clips with ffmpeg and keep the part files separate until all 3 parts verify.

- Check every finished part for duration and decode status before you report it done.

- Open each video link you plan to send and confirm the video plays before you send it because a link with a wrong folder path looks sent while the user sees nothing.

- Save a corrected image or file under a new filename and open the exact file before you send it. Confirm the opened file shows the correction because the app can serve a cached copy of the old file under the old name.

- Report honest caveats with the finished video such as a drifting face, a prop that is not visible or a character shown in the wrong place.

- Verify an upload in the live profile and dashboard and notifications before you report it live because a success toast can appear while the post leaves no trace.

- When a post has no trace a few minutes after the toast, retry the upload in a fresh session and verify it again in the live profile.

- Ask the user whether to upload the finished episode or build the next one first when both are live options and do not upload to a channel the user did not name.

## Handle integrity rejections

- Treat a video integrity rejection as different from a daily budget error because it has no 429 and no do not retry quota message.

- Do not retry or reword a rejected clip in the same run and record the rejected clip numbers before you stop that batch.

- Redesign the rejected character with different distinctive features such as different shoes and accessories and no white gloves while you keep the narrative traits the story needs.

- State the redesign as best effort and not a guarantee because the check runs on each render and some clips can pass with the same design while others fail.

- Change the guest character or switch the episode to a different medium when the same design keeps failing across batches.

## Stop cleanly on the daily video budget and resume

- Count the clips you used in the day and record the next clip number when you stop.

- Stop at once on a daily budget error with a do not retry message and do not retry that day.

- Resume after the reset from the recorded next clip and never rebuild clips that already finished.

- Never state a daily clip quota number because the published number is not known and the count you observed is only that day count.

## Recover a clip that will not download

- When a finished clip does not arrive after generation, download it again from the same project because a second download costs no generation credit.

- Treat a failed download as a transfer failure and not a failed generation because the clip already exists in the project.

- Ask the user to send the finished clip file from the project when a second download also fails and name the project, the card and the clip number so the user can find it at once.

- Do not regenerate a finished clip to fix a download failure because regeneration spends credit and the new file can fail the same transfer.

- Record the clip as finished once the file arrives by download or from the user and continue the build from the next unfinished clip.

## Available connectors

- Use muse.connector_search to find other connectors and muse.skill_search to find related skills.

- If nothing here fits, look on the web for a maintained API or MCP server and set it up with Custom Connectors and MCPs, or build a custom connector.

## Alternatives for better results

- Build one proof episode from the storyboard alone before a full series because a proof build surfaces empty speaker lists and missing mixing rules early.

- Offer a short progress note during long builds and uploads because waiting without news reads as silence.

- Keep the series bible in one document with locked voices, clip math and copy paste commands so another agent can continue the same series.