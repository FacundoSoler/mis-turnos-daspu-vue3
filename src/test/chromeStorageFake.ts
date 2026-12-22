type StorageData = Record<string, unknown>;

/**
 * In-memory stand-in for chrome.storage.local, covering the promise-based get/set calls the extension makes.
 * set() updates the data synchronously, so callers that don't await it are still observable right after.
 */
export const createChromeStorageFake = (initialData: StorageData = {}) => {
    let data: StorageData = structuredClone(initialData);

    const local = {
        get: async (keys: null | string | StorageData): Promise<StorageData> => {
            if (keys === null) return structuredClone(data);
            if (typeof keys === 'string') return keys in data ? { [keys]: structuredClone(data[keys]) } : {};
            return Object.fromEntries(
                Object.entries(keys).map(([key, defaultValue]) => [key, key in data ? structuredClone(data[key]) : defaultValue])
            );
        },
        set: async (items: StorageData): Promise<void> => {
            data = { ...data, ...structuredClone(items) };
        },
    };

    return {
        chrome: { storage: { local } },
        getData: () => data,
    };
};
