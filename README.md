# canopy/navigation

Navigation and app lifecycle for Canopy native apps.

| Module | What it does |
|---|---|
| `Navigation` | A pure-value, non-empty navigation stack (`push`, `pop`, `replace`, `reset`, `current`, ...). No native code. |
| `Navigation.Stack` | A `Native` view that renders a `NavStack` with its transition. |
| `Lifecycle` | App state (foreground/background), memory pressure and the Android back press as `Sub`s, plus `allowDefaultBack`. |
| `AppShell` | Status-bar style (`Cmd`) and the system colour scheme (`Sub`). |

Under the consolidation plan's rules R1 and R2 (`canopy/native/plans/CONSOLIDATION.md`) the
package owns every part of these capabilities and names its modules by domain, with no `Native.`
prefix:

| Part | File |
|---|---|
| Canopy API | `src/Navigation.can`, `src/Navigation/Stack.can`, `src/Lifecycle.can`, `src/AppShell.can` |
| Android impl | `native/android/LifecycleModule.java`, `native/android/AppShellModule.java` |
| iOS impl | `native/ios/CanopyLifecycleModule.mm`, `native/ios/CanopyAppShellModule.mm` ([MAC-VALIDATE]) |
| Autolink manifest | `native.json` (streaming modules `Lifecycle` and `AppShell`) |
| Test mocks | `external/*.js` (the Node harness mocks; the modules do not `foreign import` them) |

The shared runtime Java the modules build on (`com.canopyhost.modules.StreamingBridge`,
`com.canopyhost.permissions.*`, `com.canopyhost.ModuleReply`) lives in the canopy/native host,
not here (CONSOLIDATION W1-3), so packages such as voice, assistant and notify do not depend on
canopy/navigation.

## Usage

```elm
import Lifecycle
import Navigation as Nav

subscriptions model =
    Sub.batch
        [ Lifecycle.appState AppStateChanged
        , Lifecycle.onBackPressed (always BackPressed)
        ]

update msg model =
    case msg of
        BackPressed ->
            if Nav.isRoot model.nav then
                ( model, Lifecycle.allowDefaultBack )

            else
                ( { model | nav = Nav.pop model.nav }, Cmd.none )
```

While an app subscribes to `Lifecycle.onBackPressed`, the host intercepts back
(`MainActivity.enableBackInterception`); `allowDefaultBack` lets the system handle the next one.
`backPressed` is an event channel (`"replay": false`): a new subscriber never gets an old press.

## Wire contract

| Module | Method | Kind | Args | Reply / events |
|---|---|---|---|---|
| `Lifecycle` | `appState` | stream | `{}` | `{"state": "foreground" \| "background"}`, primed on subscribe |
| `Lifecycle` | `memoryPressure` | stream | `{}` | `{"level": "moderate" \| "low" \| "critical"}` |
| `Lifecycle` | `backPressed` | stream (event) | `{}` | `{"seq": N}`, one per press |
| `Lifecycle` | `backSeq` | one-shot | `{}` | `{"seq": N}` |
| `Lifecycle` | `allowDefaultBack` | one-shot | `{}` | `null` |
| `AppShell` | `setStatusBarStyle` | one-shot | `{"style": "light" \| "dark"}` | `null` |
| `AppShell` | `colorScheme` | stream | `{}` | `{"scheme": "light" \| "dark"}`, primed on subscribe |

Errors use the shared `{"code", "message"}` shape (`com.canopyhost.ModuleReply`).

## Tests

```sh
canopy test tests/
```
