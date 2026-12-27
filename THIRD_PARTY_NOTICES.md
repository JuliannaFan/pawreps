# Credits and distribution scope

PawReps combines independently authored project code with the attributed components below. Code is available under the [MIT license](LICENSE). Original documentation and writeup text are [CC BY 4.0](docs/CC-BY-4.0.txt), attributed to PawReps contributors. The upstream terms below still apply. The competition data and its use restrictions are separate.

## Software

* [npm inventory](docs/NPM.md) lists installed versions, registry sources, declared licenses, build estimates and developer tools. [Full production license texts](web/public/licenses.txt) ship with the site. Fontsource delivers DM Sans and Bricolage Grotesque under the SIL Open Font License. The fonts are unmodified. The axe runner is test-only.
* [Motion credits](docs/MOTION.md#attribution-and-payload) list source commits, modifications, weight provenance and transfer measurements. [CountOut and One Euro notices](web/public/pose/NOTICE.txt) cover adapted counter and smoothing code. MediaPipe Tasks Vision and the unmodified Google Pose Landmarker Lite float16 task, version 1, have separate source links there. Both are distributed with [Apache 2.0](web/public/pose/LICENSE). No face-recognition model is used.
* [Analysis dependencies](docs/CARE.md) and the [local environment](ml/requirements.txt) identify data-science packages and licenses. The hosted notebook prints actual runtime versions. SciPy uses the MIT-licensed HiGHS solver. Python packages are installed by the operator, not vendored.
* The [Kaggle competition input](https://www.kaggle.com/competitions/petfinder-ai-fur-good/data) supplied 14,993 historical training rows. Follow the [competition rules](https://www.kaggle.com/competitions/petfinder-ai-fur-good/rules) for access. No source rows, listing imagery, row-level predictions or rescuer IDs are redistributed. The exported CareNeed model is fitted to that input for this competition. This repository does not grant rights to commercialize the underlying data. The motion classifier uses original synthetic signals. See [source and limits](docs/MOTION.md).

## Illustrative images

Milo, including its small rendition, and the exercise sprite are original synthetic artwork made with the built-in OpenAI image tool. [Prompts](docs/ART.md) describe the assets. We used AI coding assistance, generated artwork and synthesized narration for the walkthrough. Exercise demonstrations use generated landmark sequences. No participant or animal depicted endorses the project.

[Openverse records](docs/photo-credits.json) include the creator, original landing page, license URL and image URL for each of the following CC0 1.0 photographs. They were resized, encoded in WebP and displayed with fictional profiles.

| File | Creator | Source |
|---|---|---|
| nori.webp | Maxinjo | [F2 Savannah Cat (portrait)](https://commons.wikimedia.org/w/index.php?curid=185799355) |
| peach.webp | iezalel7williams | [Cat portrait by iezalel williams IMG_2980-004 - Canon EOS 700D](https://www.flickr.com/photos/181765699@N08/48051761348) |
| chai.webp | jf2c | [Half cat portrait](https://www.flickr.com/photos/34618278@N00/23631712913) |
| pip.webp | Lottie's pets & stuff | [Office dog portraits](https://www.flickr.com/photos/36943025@N07/26381504586) |
| bean.webp | Lottie's pets & stuff | [Office dog portraits](https://www.flickr.com/photos/36943025@N07/26407452085) |
