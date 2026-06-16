// canopy/navigation — Native.AppShell external FFI shim.
//
// IMPORTANT: src/Native/AppShell.can does NOT `foreign import` this file. Every native call it
// makes goes through `Native.Module` (canopy/native's external/native-module.js): the generic
// __canopy_call / __canopy_cancel ABI, module "AppShell", the streaming method colorScheme (a
// Sub via Native.Module.callStreaming) and the one-shot setStatusBarStyle (a Cmd via
// Native.Module.call). The REAL work lives in the host module:
//   • Android: com.canopyhost.modules.AppShellModule (WindowInsetsController for the status bar;
//              a uiMode ComponentCallbacks for the scheme), pushing the scheme via
//              StreamingBridge.emit (backed by the C++ canopy::StreamingJniModule("AppShell")).
//   • iOS:     a future "AppShell" NativeModule (preferredStatusBarStyle / UITraitCollection).
//
// THE WIRE CONTRACT (host module "AppShell"):
//   setStatusBarStyle (one-shot) args {"style":"light"|"dark"} -> null
//   colorScheme       (stream)   args {}                       -> {"scheme":"light"|"dark"}  (primed)
// The stream is open-ended (no terminal {"$done":true}); it ends only on unsubscribe. Nothing
// binary ever crosses — app-shell is pure JSON.
//
//   style "light" = LIGHT status-bar content (white icons, for a dark bar);
//   style "dark"  = DARK content (black icons, for a light bar).

// ----------------------------------------------------------------------------
// Node test-harness mock. Registers an in-memory "AppShell" module. colorScheme primes "light"
// on subscribe; the mock exposes pushScheme so a test can flip the theme. setStatusBarStyle
// records the last style and resolves null.
// ----------------------------------------------------------------------------

function _AppShell_installMock(bus) {
    var streams = [];
    var lastStyle = null;

    function emitScheme(scheme) {
        var json = JSON.stringify({ scheme: scheme });
        for (var i = 0; i < streams.length; i++) {
            try { streams[i]('', json); } catch (e) { /* drop a dead sink */ }
        }
    }

    bus.register('AppShell', function (method, args, resolve) {
        try {
            switch (method) {
                case 'setStatusBarStyle':
                    lastStyle = (args && args.style) || 'dark';
                    return resolve('', 'null');
                case 'colorScheme':
                    streams.push(resolve);
                    resolve('', JSON.stringify({ scheme: 'light' }));  // prime
                    return;
                default:
                    return resolve(JSON.stringify({ code: 'module_not_found', message: 'AppShell.' + method }), '');
            }
        } catch (e) {
            return resolve(JSON.stringify({ code: 'rejected', message: String(e) }), '');
        }
    });

    return {
        pushScheme: function (scheme) { emitScheme(scheme); },
        lastStatusBarStyle: function () { return lastStyle; }
    };
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = { installMock: _AppShell_installMock };
}
