# A separate TV screen: what the web app can do, and what needs a native iPhone app

## Three different things

| | What the TV shows | Who can do it |
|---|---|---|
| Video over AirPlay | Only the demo video | The web app (D132) |
| Screen Mirroring | The same picture as the iPhone | iPhone itself (D133) |
| A separate screen | Its own layout, while the iPhone shows other controls | Over AirPlay: **only a native app** |

A web page on iPhone has one screen. Safari has no way to draw a second one on a connected display, and AirPlay takes video files, not a web layout. AirPlay therefore never gives a web app a TV interface by itself.

## What LevelApp does now (D134)

The TV opens its own small page, `…/tv/`, and the phone tells it what to show. That works with a TV that has a web browser, a computer or tablet connected to the TV, or a second window on the same computer. An **Apple TV has no web browser**, so with only an Apple TV this needs the native part below.

## The native part, if wanted later

Apple's way: [Presenting content on a connected display](https://developer.apple.com/documentation/uikit/presenting-content-on-a-connected-display).

- An iPhone app around the existing web app (a `WKWebView`), so workouts, history and design stay one code base.
- A second scene with the role `windowExternalDisplayNonInteractive`. From iOS 27 the app gets it only after registering a scene accessory (`UISceneAccessory.externalNonInteractive`, `registerSceneAccessory`); before that iOS created it by itself, so older versions need the earlier method too.
- That scene shows the same `/tv/` page in a second web view. Only the connection changes: a bridge inside the app takes the place of the network (`src/tv/link/transport.ts`, one more `Connect`). Scenes, clock and TV layout stay as they are.
- The person still starts Screen Mirroring in Control Center. No app may start it.
- Existing data lives in Safari's storage and doesn't move into a new app by itself: export a backup first, import it there.

Needed: a Mac with Xcode, and an Apple developer account (paid, yearly) to keep the app installed or share it. It must be tried on a real iPhone and Apple TV.
