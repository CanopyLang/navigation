// canopy/navigation — Native.Navigation external FFI shim. INTENTIONALLY EMPTY of behavior.
//
// Native.Navigation is a PURE-VALUE module — a non-empty NavStack with push/pop/replace, all
// ordinary Canopy data and `update` logic. It makes NO native call, declares NO `foreign
// import`, and needs NO host module. It is fully unit-testable on Linux with canopy/test.
//
// This file exists only so the package's `external/` directory documents that fact in one
// place: there is no "Navigation" module on the host side, no wire contract, nothing to mock.
// (Contrast Lifecycle/AppShell, which DO speak the Native.Module ABI and ship real host
// modules + mocks.)

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {};  // no installMock: nothing native to fake
}
