# Fix for YouTube Player Hook API Loading Bug

## Bug Description
The `useYouTubePlayer` hook had a bug where the YouTube IFrame Player API's `onYouTubeIframeAPIReady` callback is only invoked once per browser session when the API script loads. On subsequent mounts of the hook (e.g., navigating from one lesson page to another and back), if `window.YT.Player` already exists (indicating the API is loaded), the script is not reloaded (which is correct), but the `onYouTubeIframeAPIReady` callback is not fired again because it was already called during the initial load. This caused the player initialization code inside the callback to never run on subsequent mounts, leaving the player uninitialized.

## Fix Applied
The fix involves extracting the player initialization logic into a standalone function `initializePlayer` and modifying the hook's initialization effect to:

1. Check if the YouTube API is already loaded (`window.YT && window.YT.Player`) on every mount (via an effect that runs once but uses a session-wide flag to prevent duplicate script setup).
2. If the API is loaded, directly call `initializePlayer()` to set up the player instance.
3. If the API is not loaded, set up the global `onYouTubeIframeAPIReady` callback to `initializePlayer` and load the API script (only once per session using a flag on `window.__YT_API_SETUP_DONE`).

This ensures that:
- On the first mount, if the API is not loaded, we set up the callback and load the script; when the API loads, the callback initializes the player.
- On subsequent mounts, if the API is already loaded, we initialize the player immediately without waiting for the callback.

## Verification Steps and Results
To verify the fix, we created a test page at `/test-youtube` that uses the hook with a known YouTube video ID (`dQw4w9WgXcQ`).

**Verification Process:**
1. **First Mount:** Navigated to `/test-youtube` and observed the duration displayed in the UI.
   - Result: Duration displayed as `214` (nonzero, indicating successful player initialization and metadata loading).
2. **Remount Without Page Refresh:** 
   - Navigated to `/temp` (a temporary page) to unmount the test page component while keeping the browser session alive (thus keeping `window.YT` loaded).
   - Navigated back to `/test-youtube` to remount the component.
   - Observed the duration displayed in the UI again.
   - Result: Duration displayed as `214` (nonzero, confirming the player initialized correctly on the second mount).

**Console Verification (additional):**
- In the browser console, `window.testPlayer.getDuration()` returned `214` both before and after navigation, confirming the player instance was ready and able to report duration.

## How the Fix Works
- The session-wide flag `window.__YT_API_SETUP_DONE` ensures the API script and callback are set up only once per browser session, preventing duplicate script insertions.
- By checking `window.YT && window.YT.Player` directly in the mount effect, we handle the case where the API is already loaded (common on subsequent mounts) and initialize the player immediately.
- The `initializePlayer` function is self-contained and uses the current `videoId` and `containerRef` from the hook's scope, ensuring each mount gets its own player instance with the correct props.

## Files Modified
- `frontend/src/hooks/useYouTubePlayer.js`: Fixed the hook to handle API loading correctly on initial and subsequent mounts.

## Commit Message
feat: fix useYouTubePlayer hook to initialize player on subsequent mounts when YouTube API is already loaded