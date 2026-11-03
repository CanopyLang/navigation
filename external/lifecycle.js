// canopy/navigation — Native.Lifecycle external FFI shim.
//
// IMPORTANT: src/Native/Lifecycle.can does NOT `foreign import` this file. Every native call it
// makes goes through `Native.Module` (canopy/native's external/native-module.js): the generic
// __canopy_call / __canopy_cancel ABI, module "Lifecycle", streaming methods appState /
// memoryPressure / backPressed (Subs via Native.Module.callStreaming) and the one-shot
// allowDefaultBack (a Cmd via Native.Module.call). The REAL work lives in the host module:
//   • Android: com.canopyhost.modules.LifecycleModule (ProcessLifecycleOwner / onTrimMemory /
//              the OnBackPressedDispatcher), pushing stream events via StreamingBridge.emit
//              (backed by the C++ canopy::StreamingJniModule("Lifecycle")).
//   • iOS:     a future "Lifecycle" NativeModule over UIApplication notifications.
//
// So this file is a THIN companion, kept for two reasons:
//   1. It documents, in one place, the JSON wire shapes the host module must speak.
//   2. It provides the Node TEST-HARNESS mock so the effect manager can be exercised off-device
//      (mirrors billing.js's installMock). On Hermes `module` is undefined and this whole block
//      is skipped — the package behaves as if this file were absent.
//
// THE WIRE CONTRACT (host module "Lifecycle"):
//   appState         (stream)  args {} -> {"state":"foreground"|"background"}   (primed on subscribe)
//   memoryPressure   (stream)  args {} -> {"level":"moderate"|"low"|"critical"}
//   backPressed      (stream)  args {} -> {"seq":N}                             (one per back press)
//   backSeq          (one-shot)args {} -> {"seq":N}   (current N; the subscriber drops seq <= it)
//   allowDefaultBack (one-shot)args {} -> null
// Every stream is open-ended (no terminal {"$done":true}); it ends only on unsubscribe
// (Process.kill -> __canopy_cancel). Nothing binary ever crosses — lifecycle is pure JSON.

// ----------------------------------------------------------------------------
// Node test-harness mock. Registers an in-memory "Lifecycle" module on the same mock-native
// bus the canopy/native harness installs. appState primes "foreground" on subscribe; the mock
// exposes pushAppState / pushMemory / pushBack so a test can drive transitions. allowDefaultBack
// resolves null. Mirrors BillingModule's streaming sinks.
// ----------------------------------------------------------------------------

function _Lifecycle_installMock(bus) {
    // `bus` is harness/mock-native-modules.js's registry: bus.register(name, handler) where
    // handler(method, args, resolve) and resolve(errJson, resultJson) mirrors __canopy_resolve.
    // For streaming, the harness keeps the row alive across multiple resolve('', eventJson).
    var streams = { appState: [], memoryPressure: [], backPressed: [] };
    var backSeq = 0;

    function pushTo(channel, json) {
        var sinks = streams[channel] || [];
        for (var i = 0; i < sinks.length; i++) {
            try { sinks[i]('', json); } catch (e) { /* drop a dead sink */ }
        }
    }

    bus.register('Lifecycle', function (method, args, resolve) {
        try {
            switch (method) {
                case 'appState':
                    streams.appState.push(resolve);
                    resolve('', JSON.stringify({ state: 'foreground' }));  // prime
                    return;
                case 'memoryPressure':
                    streams.memoryPressure.push(resolve);
                    return;
                case 'backPressed':
                    streams.backPressed.push(resolve);
                    return;
                case 'allowDefaultBack':
                    return resolve('', 'null');
                case 'backSeq':
                    return resolve('', JSON.stringify({ seq: backSeq }));
                default:
                    return resolve(JSON.stringify({ code: 'module_not_found', message: 'Lifecycle.' + method }), '');
            }
        } catch (e) {
            return resolve(JSON.stringify({ code: 'rejected', message: String(e) }), '');
        }
    });

    // Test drivers (not part of the device contract): let a test simulate OS events.
    return {
        pushAppState: function (state) { pushTo('appState', JSON.stringify({ state: state })); },
        pushMemory: function (level) { pushTo('memoryPressure', JSON.stringify({ level: level })); },
        pushBack: function () { backSeq++; pushTo('backPressed', JSON.stringify({ seq: backSeq })); }
    };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { installMock: _Lifecycle_installMock };
}
