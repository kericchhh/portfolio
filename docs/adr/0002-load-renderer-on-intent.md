# Load the desktop renderer on first visitor intent

On desktop the WebGL renderer used to start at the window `load` event. Creating the WebGL context, compiling shaders and parsing the model block the main thread in one long task, which cost about 430 ms of Total Blocking Time in Lighthouse and capped the Performance score at 81.

The renderer now waits until the page has loaded and the visitor first moves the pointer, presses a key, scrolls, touches or focuses something. The still image covers the stage until then, so nothing changes visually for a visitor who does not interact. Section previews still work because they need a hover or focus, which triggers the load. Narrow touchscreens keep waiting for Inspect or a model command.

A real GPU creates the context much faster than the software renderer Lighthouse uses, so the delay after the first interaction is short in practice.

The load waits for an idle moment after that first interaction, so the input that triggered it paints before the heavy work starts. A deep link such as `/#work` shows the still image until the first interaction, and the screen preview appears after that.
