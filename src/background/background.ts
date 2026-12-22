chrome.runtime.onMessage.addListener((request, _sender, sendResponse) => {
    if (request.action === 'TRIGGER_SYNC') {
        console.log('TRIGGER_SYNC message request received.');
        // 1. El background va a buscar los datos a la fuente de verdad
        chrome.storage.local.get(['turnos'], (result) => {
            if (result.turnos) {
                // 2. Ejecuta la lógica pesada

                //syncDataToSupabase(result.pendingTurns);

                executeSyncSupabase().then((result) => {
                    sendResponse({ status: "OK", data: `${result}` })
                }).catch((error) => {
                    sendResponse({ status: "ERROR", errorMessage: `Error sincronizando datos locales con base de datos en la nube. 
                        Detalles: ${error.message}` })
                })
            }
        });
    }
});

async function executeSyncSupabase() {
    return "Sincronizacion exitosa."
}