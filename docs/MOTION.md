# Motion verification · version 1

**Evidence status**  
The camera path runs the real MediaPipe pose model locally. The movement classifier was trained and evaluated on generated signals. Its score cannot establish identity, physical safety or the authenticity of a workout. A separate live study is pending.

## What earns a simulated unlock

1. Start a 60-second camera session. Keep one person in view. A side or three-quarter view helps with squats. Face the camera for jacks or seated raises.
2. Complete five squats, eight jumping jacks or six seated raises. A cycle starts at rest, passes the upper progress threshold and returns to rest.
3. At a random time 18–35 seconds into the set, the app asks for the left hand, the right hand or both. Lower both hands first. Within ten seconds, raise the specified hand or hands and hold for two continuous seconds. The counter pauses during the prompt.
4. A valid set must reach the rep target, answer the prompt, finish the full interval and retain at least 50% mean joint visibility. Given those gates, scores at or above 0.51 pass, scores from 0.41 up to 0.51 enter review, and lower scores fail. Review holds the credit. A pass is also subject to the local ledger, daily cap and available reserve.
5. Local file playback counts up to the first 60 seconds. Because a recording cannot answer a fresh prompt, it can receive at most a review. The two judge traces are accelerated synthetic joint sequences. One responds to a fixed left-hand cue and one misses it. Both run the same landmark measurements, counter and scoring code as camera input, bypassing pose detection. Only the passing trace can simulate an unlock.

## Implementation and limits

- [Local session](../web/src/motion.ts) loads the self-hosted WASM runtime and Lite model on camera or file use. Audio stays off. The pose model runs on one person. The browser draws a mirrored live overlay. Session cleanup stops camera tracks, revokes clip URLs and closes the model. The app stores no raw video or landmarks.
- [Measurements](../web/src/motionCore.ts) use the better-visible leg’s 3D knee and hip flexion for squats. Jacks require both arms and feet to open and close, scaled by body proportions. Seated raises use shoulder angle and wrist height and can tolerate legs outside the frame. A frame needs joint confidence of at least 0.5. A gap longer than 0.45 s resets the movement. A One Euro filter smooths the counter input. The normalized motion must move from at most 0.2 to at least 0.8 and back. The allowed active interval is 0.32–8 seconds for jacks and 0.5–8 seconds for squats and raises.
- [Verification training](../ml/train_verification.py) uses ten descriptors from a 10 Hz progress signal. They are standard deviation, mean absolute speed and acceleration, dominant frequency and its fraction of spectral power between 0.12 and 2 Hz, mean bilateral difference, visibility, mean absolute third difference, cue latency and coefficient of variation of rep intervals. A missed cue receives a latency of 10 s. The live implementation evaluates only the relevant Fourier bins. The Python implementation uses an FFT.
- The logistic classifier uses balanced class weights, train-only standardization and a fixed random seed of 1443. [Exported weights](../models/verification.json) include a synthetic test vector. Vitest compares the TypeScript probability with scikit-learn’s result to ten decimal places.
- A cooperative stand-in can respond correctly. A modified browser can also fabricate a local decision. Low light, frame drops, limited mobility, camera placement and limb occlusion can cause false negatives. The prompt favors people who can respond quickly. This prototype cannot authorize payments or support a fraud accusation. No face-recognition or third-party anti-spoof weights are included.

## What we measured

[Recorded metrics](../models/verification_metrics.json) are from **1,296 synthetic sessions**. Each simulated person shares a characteristic pace, visibility and noise across trials. The generator varies range, periodicity, cue delay and confidence by scenario. It starts downstream of pose estimation. It never tests camera accuracy. Groups of 28, 10 and 10 simulated people form the training, validation and test sets. No group crosses partitions. Different assumptions about cue response or signal noise could materially change these results.

| Held-out synthetic test | Result |
|---|---:|
| Simulated test sessions | 270 |
| Genuine-class simulations / attack simulations | 90 / 180 |
| Score ROC AUC | 0.9459 |
| Average precision | 0.8696 |
| False acceptance after gating | 10 / 180 = 5.56% |
| False rejection including reviews | 8 / 90 = 8.89% |
| Rep MAE vs generated full cycles, genuine class | 0.1889 |

The validation grid minimizes twice the false acceptance rate plus the false rejection rate. The selected threshold gave 4.44% false acceptance and 7.78% false rejection on validation. The review cutoff is the highest candidate at least 0.10 below the pass threshold that rejects at most 5% of otherwise eligible genuine validation sets on score alone. The reported classifier scores do not estimate calibrated probabilities of authenticity.

| Simulated attack | Blocked on test |
|---|---:|
| Camera shake | 30 / 30 |
| Screen replay | 27 / 30 |
| Partial movements | 30 / 30 |
| Stand-in ignoring the cue | 25 / 30 |
| Still pose | 30 / 30 |
| Looped clip | 28 / 30 |

The simulated stand-in class includes some successful cue responses. “Blocked” combines reviews and rejections. The generator separately simulates underlying movements and visibility. The browser uses observed joints and carries forward the last signal during tracking gaps. This distribution shift is another reason to test on real users.

## Reproduce and test

Run from the repository root with the Python packages in [requirements.txt](../ml/requirements.txt) and the web packages installed.

```sh
python ml/train_verification.py
cd web
npm test -- tests/motion.test.ts
```

Two additional recorded squat fixtures from CountOut exercise the counter on public landmark sequences. Both counted 3 of 3 reps against upstream annotations in the local regression run. This small reuse check covers neither the detector nor the verification classifier. The source sequences are excluded from this repository. To rerun from the web directory, fetch the MIT repository’s coordinates into a temporary directory and use the optional test path.

```sh
export COUNTOUT_FIXTURES="$(mktemp -d)"
for id in 49038 52106; do
  curl -fsSL "https://raw.githubusercontent.com/saga-of-thakar/countout/45deb9abd0ea08d33e5952ff7ffb7223074756e2/fixtures/real/squat_real_${id}.json" -o "$COUNTOUT_FIXTURES/squat_real_${id}.json"
done
npx vitest run tests/motion.test.ts
```

A separate headless Chrome integration check used a fake camera device and a generated WebM clip with no people. It exercised same-origin model/WASM loading, stream cleanup, low-rep rejection, both judge traces, denied permission, a missing file, a damaged MP4 and a blocked model request. The test used no participant footage.

## Optional supervised study

This study is separate from the [seven-day product pilot](PILOT_PROTOCOL.md). Obtain informed consent **before** starting. Give the organizer’s identity, deletion date, private return channel and withdrawal contact. Ask adults to choose a comfortable option, skip any task or stop freely. Do not film the session or recruit bystanders. Use only consented volunteers and their own authorized clips in replay tests.

> We are testing counting mistakes and whether the camera check can distinguish planned trial types. Participation is voluntary. The camera processes your movement on this device. The study file contains a random set ID, participant code, planned trial, observed count, automatic count, hand-check result, ten movement summaries and any optional setup details you choose. These measurements can link your sets. You can decline the export or decide not to share it. If you share the file privately, we will use it to evaluate and train a research model, report group summaries and delete individual records within 30 days of study end. You can request deletion by participant code before aggregation. The ordinary local demo ledger and downloaded files are separate.

1. Recruit at least 10 consenting adults, aiming for 20 or more. Assign a random code such as P80412 to each person. Keep one code across devices and exercises. Keep each performer and any replay of their movements in the same group.
2. Plan three genuine sets per exercise per person and controlled examples of each test type where feasible. Label the planned trial before viewing model output. Have an observer count completed cycles independently. Exclude the hand check. Record device, lighting, distance and age band only if volunteered.
3. Use the live camera route only. From the result page expand **Optional movement study**, confirm separate export consent, enter the assigned code, planned trial, manual count and optional conditions, then download one CSV per set. The browser sends nothing automatically. Keep at most one reviewed copy per set.
4. Place consented files in a private folder outside the repository. Exclude rehearsals, withdrawals, recordings without consent and duplicate exports. Run the following from the repository root with private paths.

```sh
python ml/verification_study.py /private/study-exports --out /private/study-results
```

The [study loader](../ml/verification_study.py) checks file schema, consent, sample uniqueness, camera source and participant-code syntax. It combines files only in temporary storage. The training code requires at least ten distinct codes and disjoint people in all partitions, each containing genuine and attack examples. It trains real and synthetic models separately. The private model omits individual test vectors. Never commit individual files, code mappings or private artifacts. Report sample composition, exclusions, test denominators, human-count MAE, ROC AUC, average precision, false acceptance, false rejection and attack-specific blocking. Retain a real-world limitation statement even if the results look favorable.

## Attribution and payload

| Component | Source and license | Use |
|---|---|---|
| MediaPipe Tasks Vision 0.10.22-rc.20250304 | [Published JavaScript package](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304), Apache-2.0 | Unmodified runtime and matching WASM assets, copied locally at install |
| Pose Landmarker Lite float16, version 1 | [Unmodified task weights](https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task), [official model description](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker#models), [maintainer license statement](https://github.com/google-ai-edge/mediapipe/issues/6355#issuecomment-5997480830), Apache-2.0 | Google’s pretrained 33-point model. Individual training images are unavailable here. No retraining or redistribution of underlying training data. |
| CountOut | [Sagar Thakar, commit 45deb9a](https://github.com/saga-of-thakar/countout/tree/45deb9abd0ea08d33e5952ff7ffb7223074756e2), MIT | Adapted cycle state machine, fixture reader and optional regression fixtures |
| One Euro Filter | [Géry Casiez, Inria, commit 3e2b68b](https://github.com/casiez/OneEuroFilter/blob/3e2b68b692be3465444057698819ac258ddcdc71/javascript/OneEuroFilter.js), BSD-3-Clause | Adapted smoothing equations with local cutoffs |
| Motion classifier | [PawReps synthetic generator](../ml/train_verification.py), MIT | Original model, no external training records |

The [Apache license](../web/public/pose/LICENSE) and [MIT/BSD notices](../web/public/pose/NOTICE.txt) accompany the static site. The Lite bundle SHA-256 is `59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a`.

Independent gzip-9 sizes without filenames or timestamps are 4,955,705 bytes for the Lite model, 39,623 for the JavaScript module, 2,949,251 for the SIMD runtime pair or 2,945,861 for its fallback, and 696 for the classifier JSON. These are component measurements. Actual transfer depends on server compression. Only one WASM variant loads for camera or clip processing. Judge traces require neither the pose weights nor WASM.

## Version 2 comparison

Of the 180 simulated attacks, 91 passed count and visibility checks, 11 also met the cue and 10 also passed the classifier. Of 90 genuine-class simulations the withheld counts were 0, 8 and 8. Most of the observed improvement came from the cue. One additional block provides little evidence of generalization. Before funding a real campaign compare all three checks with manual counts, unseen participants and separate replay trials.
