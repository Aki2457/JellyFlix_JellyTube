<div align="center">

# JellyTube

A YouTube-inspired custom CSS theme for Jellyfin, forked from JellyFlix.

</div>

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

To remove the theme, clear the Custom CSS field and save again.

## Scope

This repository currently contains a CSS-only visual theme. CSS can restyle Jellyfin Web, but it cannot implement real dislikes, like/dislike counts, tags as new data, or a Shorts feed. Those features require changes to the Jellyfin web client or a plugin.

## Compatibility

Verified on Jellyfin Server and Web 10.11.11.
