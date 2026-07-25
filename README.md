<div align="center">

# JellyTube

A YouTube-inspired custom CSS theme for Jellyfin, forked from JellyFlix.

</div>

## Current release

`jellytube.css` is the exact theme currently deployed on JellyTube. It provides the dark YouTube-style palette and red accent variables used as the foundation for the theme.

The older, more extensive JellyFlix-derived stylesheet remains available as `default.css` for reference.

## Install

1. Open Jellyfin.
2. Go to **Dashboard → Branding**.
3. Copy the contents of [`jellytube.css`](./jellytube.css) into **Custom CSS code**.
4. Select **Save** and refresh Jellyfin Web.

To remove the theme, clear the Custom CSS field and save again.

## Scope

This repository currently contains a CSS-only visual theme. CSS can restyle Jellyfin Web, but it cannot implement real dislikes, like/dislike counts, tags as new data, or a Shorts feed. Those features require changes to the Jellyfin web client or a plugin.

## Compatibility

Verified on Jellyfin Server and Web 10.11.11.
