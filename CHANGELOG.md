# Changelog

## 2.0.0 (unreleased)

- **Breaking: the modules are named by domain** (CONSOLIDATION W2-4, rule R2):
  `Native.Navigation` is now `Navigation`, `Native.Navigation.Stack` is `Navigation.Stack`,
  `Native.Lifecycle` is `Lifecycle` and `Native.AppShell` is `AppShell`. The functions, types and
  wire contract are unchanged. There are no re-export shims (rule R6).
- The shared runtime Java (`StreamingBridge`, `RuntimePermissions` and the other
  `com.canopyhost.permissions` classes) is no longer shipped here; the canopy/native host owns it
  (CONSOLIDATION W1-3). voice, assistant and notify no longer depend on this package.
- `LifecycleModule.java` and `AppShellModule.java` complete their calls through
  `com.canopyhost.ModuleReply` (W2-3). Their hand-built error JSON (which turned a quote in a
  message into `'`) is gone.
- Requires canopy/native 0.2.0 or later.
- Migration: `import Native.Lifecycle` becomes `import Lifecycle`, `import Native.AppShell`
  becomes `import AppShell`, `import Native.Navigation` becomes `import Navigation`, and
  `import Native.Navigation.Stack` becomes `import Navigation.Stack`. Qualified uses follow the
  import alias, so `import Lifecycle as Life` keeps `Life.appState`.

## 1.0.0

- First release: `Native.Navigation` (pure NavStack), `Native.Navigation.Stack`,
  `Native.Lifecycle` and `Native.AppShell`, with the Android and iOS modules.
