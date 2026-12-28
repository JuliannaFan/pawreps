# PawReps demo script and storyboard

[Watch the finished video](https://youtu.be/rerzcKb37rg) · [Try the demo](https://juliannafan.github.io/pawreps/)

**80 seconds · English AI narration · English captions**

The screen recording shows the running app. Milo is a fictional pet with an AI-generated portrait. The movement traces are synthetic, and the sponsor, balances, matches and checkout are simulated. No participant footage or real payments appear.

## Timed narration

The times below match the caption cues. The linked stills show the screens used in each sequence. The final image holds through 01:20.0.

| Time | Picture | English voiceover |
|---|---|---|
| 00:00.0–00:04.2 | [Shot 01](gallery/today.png) · Milo fills the spotlight. The care goal and the two ways to start sit beside his portrait. | What if a minute of exercise could pay for a shelter pet’s care? |
| 00:04.5–00:08.6 | [Shot 02](gallery/challenge.png) · The accelerated Judge Demo Trace shows a squat skeleton, a five-rep target and the verification bar. | Meet Milo. Finish five squats, and a sponsor unlocks one ringgit. |
| 00:09.0–00:13.6 | [Shot 03](gallery/unlock.png) · The passing trace unlocks RM1 for Milo. His simulated care fund increases. | Milo is fictional. All the money in this demo is simulated. |
| 00:14.0–00:18.6 | [Shot 04](gallery/today.png) · The three movement cards come into view. The demo switches to seated arm raises. | Choose a move. PawReps counts full repetitions on your device. |
| 00:19.0–00:23.2 | [Shot 05](gallery/raises.png) · The hand prompt interrupts the count. The trace answers it, then finishes the set. | A random hand signal asks you to respond. Your video stays private. |
| 00:23.6–00:28.5 | [Shot 06](gallery/missed-cue.png) · A second synthetic trace keeps moving through the hand prompt without answering. | This fast demonstration uses synthetic motion. Watch what happens when a replay misses the cue. |
| 00:29.0–00:33.0 | [Shot 07](gallery/ledger.png) · The failed attempt earns RM0. The ledger shows that attempt beside earlier, credited sets. | No credit. A passing set leaves a receipt in the ledger. |
| 00:33.4–00:37.8 | [Shot 08](gallery/unlock.png) · A credited receipt opens. The demo selects RM3 in the simulated checkout and shows the share options. | You can match it, or share a challenge with a friend. |
| 00:38.2–00:42.2 | [Shot 09](gallery/buddies.png) · The spotlight queue shows Milo, Nori and Pip with their individual care goals. | How do we choose who gets the next spotlight? |
| 00:42.5–00:47.9 | [Shot 10](gallery/models.png) · The CareNeed card introduces the historical listings and the validation split by rescuer. | We trained on nearly fifteen thousand adoption listings, holding out entire rescuer groups. |
| 00:48.3–00:53.1 | [Shot 11](gallery/models.png) · The validation table expands to compare models. The accompanying text reports precision for the highest-risk listings. | Of the highest ranked ten percent, sixty-three percent waited at least a hundred days. |
| 00:53.5–00:58.1 | [Shot 12](gallery/allocation.png) · The policy comparison switches the simulated pool from RM1,000 to RM10,000. | The funding plan reserves a quarter of the pool for pets needing special care. |
| 00:58.4–01:02.8 | [Shot 13](gallery/shelter.png) · The shelter form shows a CareNeed estimate and a fundraiser preview. The copy switches from English to Malay and Chinese. | Shelters can score a new listing and preview a campaign in three languages. |
| 01:03.1–01:08.2 | [Shot 14](gallery/cost.png) · The monthly simulator starts with 1,000 completions at RM0.20 each. Sponsor funding contributes RM200 of the RM648 gross scenario. | At twenty sen per workout, a thousand completions bring in two hundred ringgit. |
| 01:08.6–01:13.3 | [Shot 15](gallery/cost.png) · The match rate rises from 5% to 7.5%. Switching to card fees exposes a shortfall in the platform budget. | Matches and subscriptions could add more. Change the assumptions to see what’s left for care. |
| 01:13.6–01:19.5 | [Shot 16](gallery/today.png) · The pilot consent screen introduces the proposed seven-day study. The final shot returns to Milo. | The next test is a real pilot. Can we keep false rejections low and bring people back tomorrow? |

## Reading the results

- **Motion.** The five squats are the target. The demonstration also requires a hand response and a passing verification score. The recorded trace uses a fixed cue. Live sessions randomize the cue. [Movement checks and limitations](MOTION.md)
- **Adoption history.** CareNeed used 14,993 historical listings with five folds split by rescuer. Among the highest-risk tenth of held-out predictions, 63.00% had no observed adoption in the first 100 days. That figure is precision within the selected group. [CareNeed validation](CARE.md)
- **Funding.** The RM1 screen reward illustrates the demo. The separate monthly budget assumes RM0.20 per completion, a 5% match rate and a 2% subscription rate. It projects RM588.60 for care from RM648 gross. [Cost assumptions](COST_MODEL.md)
- **Next study.** The closing questions remain open. The proposed pilot has no reported participants or outcomes. [Pilot protocol](PILOT_PROTOCOL.md)
