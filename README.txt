ENGAGEMENT INVITATION

Open index.html in a browser. No installation, framework, or paid service is
needed. All fonts and artwork are included locally.

PHOTOS
Put your photos in assets/, then edit invitationMedia in invitation.js:
  groomPhoto: "assets/groom.jpg"
  bridePhoto: "assets/bride.jpg"
  venuePhoto: "assets/venue.jpg"

Use portrait-oriented couple photos and a landscape venue photo. The portraits
are cropped to fill their frames. Until photos are configured, labelled
placeholders are shown. No uploaded photos are stored by this website.

MUSIC
The default is an original, procedurally generated soft instrumental.
It starts when the visitor opens the invitation. There is no silent-opening option.
The round button in the bottom-right corner pauses or resumes playback.
To replace it, put an audio file you have permission to use in assets/ and set:
  musicFile: "assets/music.mp3"

DATE REVEAL
Scratching off the golden card, or using its reveal button, triggers a one-time
gold-and-blush celebration: 120 confetti pieces in two waves, including 40
stars, plus 18 twinkling sparkles around the card. The effect clears after
3.5 seconds and does not block clicks. Visitors who prefer reduced motion
see the revealed date, decorative stars, and celebration message without flying
particles. Background music continues during the celebration.

VENUE
Once confirmed, update the venue name/address in index.html and add the Google
Maps URL to directionsUrl in invitation.js. Directions remain hidden until then.
Also update the LOCATION and DESCRIPTION fields in the calendar export.

FREE HOSTING
Upload index.html, invitation.css, invitation.js, and the entire assets/
folder to a public GitHub repository. Enable GitHub Pages in Settings > Pages
using the main branch and root folder. Keep the font license files in assets/.
The resulting website and repository files are public; include only photos and
details you are comfortable sharing. No custom domain is required.

ASSETS
Floral artwork and the animated ring-exchange scene were drawn for this
invitation. The hero loops through the groom reaching for the bride's hand,
placing a ring, and a diamond sparkle. It uses SVG/CSS rather than a paid
animation service, and respects the visitor's reduced-motion preference.
Great Vibes and Cormorant Garamond are freely licensed fonts from google/fonts;
their SIL Open Font License notices are included alongside the font files.
No artwork or recordings from the reference invitation were copied.
