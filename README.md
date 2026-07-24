# JellyTube for Jellyfin

JellyTube gives Jellyfin Web a YouTube-inspired interface.

This repository has two product branches:

- `jellytube`: YouTube-style Jellyfin experience
- `jellyflix`: Netflix-style Jellyfin theme

## JellyTube 0.2.0 features

- Personal Likes and Dislikes backed by Jellyfin user ratings
- A vertical Shorts feed
- Clickable `#hashtags` from Jellyfin Tags and video descriptions
- A matching-video browser for each hashtag
- A Jellyfin playlist named `Watch Later`
- Offline saving and playback through a Chrome extension
- YouTube-inspired navigation, cards, player accents, and detail pages

## Install the complete extension

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome.
3. Enable **Developer mode**.
4. Select **Load unpacked**.
5. Choose the repository's `extension` folder.
6. Open your Jellyfin web app and sign in.

The ready-made package is available at
[`extension/dist/jellytube-0.2.0.zip`](extension/dist/jellytube-0.2.0.zip).
Extract it before using Chrome's **Load unpacked** button.

## Configure Shorts

Use either method:

1. Add the Jellyfin tag `Shorts` to short-form videos.
2. Create a Jellyfin library named `Shorts`.

Recommended short-video format:

- MP4 container
- H.264 video
- AAC audio
- 9:16 portrait aspect ratio

## Configure hashtags

Hashtags can come from:

- The video's Jellyfin **Tags** metadata field
- Words beginning with `#` in the video's Overview

Selecting a hashtag opens all matching videos available to the signed-in user.

## Appearance-only theme

The repository root retains the original CSS theme files. For the newer
appearance-only stylesheet, paste
[`extension/theme/custom.css`](extension/theme/custom.css) into:

`Jellyfin Dashboard > Branding > Custom CSS`

CSS alone cannot provide ratings, Shorts, playlist actions, or offline storage.

## Development

Run the extension checks from the `extension` directory:

```powershell
npm test
```

The MIT license inside `extension` applies to the original extension code in
that directory.

Documentation: [JellyTube Docs](https://jellytube.readme.io/docs/getting-started)
