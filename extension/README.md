# JellyTube for Jellyfin

JellyTube gives Jellyfin Web a YouTube-inspired interface and adds:

- Personal Like and Dislike controls backed by Jellyfin user ratings
- A vertical, swipeable Shorts feed
- Clickable hashtags with a matching-video browser
- A Watch Later playlist backed by Jellyfin playlists
- Local offline saving and playback inside the extension
- A dark video-first theme with red playback accents

## Install the complete version

1. Open Chrome and visit `chrome://extensions`.
2. Turn on **Developer mode**.
3. Select **Load unpacked**.
4. Choose this `jellytube` folder.
5. Open your Jellyfin web app and sign in.

The extension activates only after it recognizes a signed-in Jellyfin Web page.

## Use Shorts

Choose either setup:

1. Add the Jellyfin tag `Shorts` to each short-form video.
2. Create a Jellyfin library named `Shorts` and place the videos there.

Select the floating **Shorts** button in Jellyfin. Videos scroll vertically and
auto-play when mostly visible. Browser-compatible source formats direct play.

Recommended source format:

- MP4 container
- H.264 video
- AAC audio
- 9:16 portrait aspect ratio

## Likes and dislikes

Open a video detail page. The new Like and Dislike buttons save the signed-in
user's personal rating through:

- `POST /UserItems/{itemId}/Rating?likes=true`
- `POST /UserItems/{itemId}/Rating?likes=false`
- `DELETE /UserItems/{itemId}/Rating` to clear a selected rating

Jellyfin stores this per user. It does not create a public social like count.

## Hashtags

JellyTube displays clickable hashtags from either source:

- Values in the video's Jellyfin **Tags** metadata field
- Words beginning with `#` in the video's Overview

Select a hashtag to browse matching videos. Metadata tags are queried directly
through Jellyfin. Overview hashtags are indexed from up to the 500 most recent
video items in the signed-in user's accessible libraries.

## Watch Later and playlists

The first use creates a Jellyfin playlist named `Watch Later`. Later uses add
the selected video to that playlist. Other playlists remain available through
Jellyfin's normal playlist screens.

## Offline viewing

Select **Offline** on a video detail page or in Shorts. The extension downloads
the original media file into Chrome Cache Storage. Open the extension menu and
select **Open offline library** to play it without a Jellyfin connection.

Important limits:

- Chrome storage quota and free disk space control how much can be saved.
- The first version saves the original file, so browser codec support matters.
- Clearing browser or extension storage removes offline videos.
- Removing the extension removes its offline library.

## Appearance-only option

If you only want the visual theme, paste the contents of
`theme/custom.css` into:

`Jellyfin Dashboard > Branding > Custom CSS`

Custom CSS cannot add Likes, Shorts, playlists, or offline storage.

## Privacy and permissions

The extension requests access to HTTP and HTTPS pages because Jellyfin servers
can use any hostname, port, reverse proxy path, or local IP address. It only
activates after detecting a signed-in Jellyfin page. API tokens stay in the
browser and are sent only to the selected Jellyfin server.

## Development

Run the structural validation:

```powershell
npm test
```

The project is original MIT-licensed code. The upstream JellyFlix repository
was reviewed as a product reference and was not copied because it does not
publish a software license.
