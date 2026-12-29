# Self Hosted, self contained Rickroll container.

![Docker Pulls](https://img.shields.io/docker/pulls/modem7/docker-rickroll) 
![Docker Image Size (480p)](https://img.shields.io/docker/image-size/modem7/docker-rickroll/480p?label=480p) 
![Docker Image Size (720p)](https://img.shields.io/docker/image-size/modem7/docker-rickroll/720p?label=720p) 
![Docker Image Size (latest)](https://img.shields.io/docker/image-size/modem7/docker-rickroll/latest?label=latest%2F1080p) 
![Docker Image Size (2160p)](https://img.shields.io/docker/image-size/modem7/docker-rickroll/2160p?label=2160p) 
[![Build Status](https://woodpecker.modem7.com/api/badges/2/status.svg)](https://woodpecker.modem7.com/repos/2)
[![GitHub last commit](https://img.shields.io/github/last-commit/modem7/docker-rickroll)](https://github.com/modem7/docker-rickroll)

[!["Buy Me A Coffee"](https://www.buymeacoffee.com/assets/img/custom_images/orange_img.png)](https://www.buymeacoffee.com/modem7)

More info can be found [here](https://www.youtube.com/watch?v=dQw4w9WgXcQ).

This is a self-hosted Rickroll container. Point someone at it - a link, a QR code, whatever your heart desires - and they get properly rickrolled: full video and audio of Rick Astley. The video starts playing the instant the page loads; sound plays at once if their browser allows it, and otherwise the moment they click anything at all.

Image is based on nginxinc/nginx-unprivileged, runs as a non-root user, and everything needed to serve the video is baked into the image at build time - no external dependencies at runtime.

# Quick start

```bash
docker run -d -p 8080:8080 --name rickroll modem7/docker-rickroll
```

Then visit `http://localhost:8080` - see the [Configuration example](https://github.com/modem7/docker-rickroll#configuration-example) below for a docker-compose version.

Also published to GHCR if you'd rather pull from there: `ghcr.io/modem7/docker-rickroll`.

# How it works

- Every browser autoplays a muted video with zero restrictions, but by default every browser also refuses to let a page play sound without a genuine click/tap/keypress first - there's no trick or workaround for this, it's a deliberately and increasingly strictly enforced policy (the same reason YouTube and every other site with audio needs a click too). So the page first tries to play with sound, which works for the few visitors whose browser already allows it. For everyone else the video autoplays muted, and a decoy page state - a stuck-loading spinner or a fake "500 Internal Server Error" page, picked at random - entices that first click, which is all it takes to unmute. A fake cookie-consent banner sits on top of either one, since that's realistic regardless of what the rest of the page is doing.
- The video keeps loading/playing muted in the background the whole time so it's instantly ready, but it's completely covered by the decoy (unless `OVERLAY=none`) until the reveal - nothing looks suspicious, and nothing gives it away early.
- Only genuine clicks/taps/keypresses count for this (Escape and modifier keys on their own don't; the decoy just stays up until something does) - not mouse movement or scrolling, since browsers don't count those as real interaction either, and unmuting off one of those just gets the video paused by the browser's autoplay enforcement instead of actually unmuted.
- The video defaults to `object-fit: cover` (fills the whole screen), but on a narrow/portrait viewport - basically any phone - that crops a 16:9 video down to a heavily zoomed-in sliver. Below a 1:1 aspect ratio it automatically switches to `contain` (letterboxed, but the whole frame is visible) instead, regardless of the `OBJECT_FIT` setting, since cover never looks right there. Desktop/landscape is untouched.
- The video is served through nginx's mp4 module, so seeking/scrubbing and byte-range requests work properly.
- Prefer no trickery? `OVERLAY=none` shows the video straight away with no decoy, muted until the first tap or key if the browser blocks sound.
- The video isn't stored in git. It's fetched from a GitHub Release asset at build time and baked into the image, so the shipped container is still fully self-contained and works offline - git just doesn't carry the binary around.
- Built for both linux/amd64 and linux/arm64/v8.

## The decoy screens

These are the two decoy states mentioned above - unless the browser already allows sound (or `OVERLAY=none`), one of the enabled ones is shown at random, with the cookie banner on top. Clicking or pressing a key (not Escape or a modifier on its own) anywhere unmutes and reveals the video.

| Loading | Error |
| :---: | :---: |
| ![Decoy loading screen](https://raw.githubusercontent.com/modem7/docker-rickroll/master/docs/screenshots/decoy-loading.png) | ![Decoy error screen](https://raw.githubusercontent.com/modem7/docker-rickroll/master/docs/screenshots/decoy-error.png) |

These exist because of browser autoplay restrictions: browsers usually won't let a page play sound until there's been a genuine click/tap/keypress, so the video sits ready and muted in the background while one of these two screens is shown to fish for that first interaction. They're intentionally styled to look mundane or broken rather than like an obvious "click to play" button, since the whole point of the rickroll is the reveal catching you off guard. See [#146](https://github.com/modem7/docker-rickroll/issues/146) for a real report of this being mistaken for a compromise.

# Container Screenshot

![image](https://user-images.githubusercontent.com/4349962/187975538-9b7ec5db-3cf4-4dfa-964c-019eba9e272f.png)

# Tags
| Tag | Description |
| :----: | --- |
| 480p | Video starts automatically. 854x480. |
| 720p | Video starts automatically. 1280x720. |
| latest / 1080p | Video starts automatically. 1920x1080 - `latest` and `1080p` are the same image. |
| 2160p | Video starts automatically. 3840x2160. |

All tags are built from the same Dockerfile - only the baked-in video resolution differs.

# Environment Variables
| Variable | Description | Default |
| :----: | --- | --- |
| PORT | Changes the port nginx is listening on. | 8080 |
| OVERLAY | Which page state(s) can entice the first click - a comma-separated list from `error`, `loading`, one is picked at random per visit. Set to a single value to always use just that one. A cookie-consent banner shows on top of either. `none` turns off both the decoy and the banner. | both |
| TITLE | Browser tab title shown once the video is revealed. Plain text. | Rickroll |
| PRE_TITLE | Browser tab title while the loading decoy is up (the error decoy uses its own). Plain text. | Loading... |
| HEADLINE | Optional heading rendered over the revealed video (e.g. a caption). Leave unset to omit it. | (none) |
| HEIGHT | CSS height of the video element. | 100vh |
| WIDTH | CSS width of the video element. | 100% |
| OBJECT_FIT | CSS `object-fit` value for the video (`cover`, `contain`, etc). | cover |
| LOOP | Whether the video loops (`true`/`false`). | true |
| VIDEO_FILE | Filename of the video to serve, relative to the web root. A full URL (`https://...`) is also accepted and used as-is. | video.mp4 |

# Configuration example

```yaml
services:

  rickroll:
    image: modem7/docker-rickroll
    container_name: Rickroll
    ports:
      - 8080:8080
```

# Build Arguments
The video is fetched pre-transcoded from a video asset attached to a [GitHub Release](https://github.com/modem7/docker-rickroll/releases/tag/video-assets-v2) at build time, rather than being stored in git. This only matters if you're building the image yourself - the published `latest` tag already has it baked in.

| Build Arg | Description | Default |
| :----: | --- | --- |
| VIDEO_URL | URL the build downloads the (already-transcoded) video from. | [video-assets-v2/video-1080p.mp4](https://github.com/modem7/docker-rickroll/releases/download/video-assets-v2/video-1080p.mp4) |

```bash
# build the default (1080p, matches the published `latest` tag)
docker build -t rickroll:1080p .

# point it at a different resolution asset instead
docker build --build-arg VIDEO_URL=https://github.com/modem7/docker-rickroll/releases/download/video-assets-v2/video-720p.mp4 -t rickroll:720p .
```

Transcoding (4K master -> 2160p/1080p/720p/480p mp4s) happens separately, via a manually-triggered [GitHub Actions workflow](https://github.com/modem7/docker-rickroll/blob/master/.github/workflows/video-assets.yml) that runs against the master video and uploads the results to a Release. It only needs to run when the master video or the encoding settings change, not on every build. Give each new set of transcodes a new release tag and then point `VIDEO_URL` at it: builds cache the download by URL, so re-uploading under the same URL would keep shipping the old video.
