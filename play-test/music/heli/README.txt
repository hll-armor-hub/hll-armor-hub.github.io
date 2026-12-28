Helicopter music (Vietnam maps)
================================

The UH-1s play a song from their open doors as they fly in. It is loudest when
they're close, muffled far away, and it fades as they leave. If a helicopter is
shot down, its song stops.

The four songs now playing are Kevin's own (packed in snd/heli-*.js). A different
one plays each time, and none repeats until all four have played.

To use other songs:

1. Copy your song files (mp3 works best; m4a or ogg also work in most browsers)
   into this folder: music/heli/
2. Open tracks.js in this same folder with Notepad.
3. Put the file names inside the brackets, each one in quotes, with commas
   between them. For example:

       window.HELI_TRACKS=['Fortunate Run.mp3','Jungle Drop.mp3'];

   The names have to match the files exactly, including capital letters and the
   .mp3 at the end.
4. Save tracks.js and reload the game. 

Leave the list empty (window.HELI_TRACKS=[];) to go back to the built-in
placeholder tune.

Turn the music off any time: Settings > Helicopter music. The "Menu and helicopter music" volume
slider sets how loud it plays.

If you open the game straight from a file (the address starts with file://),
the song still plays but without the far-away muffling and left/right panning.
Opening it through a local web server or the website gives the full effect.
