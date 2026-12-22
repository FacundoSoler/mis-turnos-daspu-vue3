import type PatientRecord from '../models/PatientRecord';

const patientRecordKeyPrefix = 'fichaPaciente';

// DASPU pads DNIs with leading zeros on some pages ("012345678") but not in the patient form ("12345678").
const normalizeDocumentNumber = (documentNumber: string): string =>
    documentNumber.replace(/\D/g, '').replace(/^0+/, '');

const PatientService = {
    findPatientRecordIdByDocumentNumber: async (documentNumber: string): Promise<number | null> => {
        const normalizedDocumentNumber = normalizeDocumentNumber(documentNumber);
        if (!normalizedDocumentNumber) return null;

        const storage = await chrome.storage.local.get(null);
        const matchingKey = Object.keys(storage).find(key =>
            key.startsWith(patientRecordKeyPrefix) &&
            normalizeDocumentNumber((storage[key] as PatientRecord).nroDocumento ?? '') === normalizedDocumentNumber
        );

        return matchingKey ? parseInt(matchingKey.slice(patientRecordKeyPrefix.length)) : null;
    },
    getByPatientRecordId: async (id: string): Promise<PatientRecord | null> => {
        const patientRecordKey = `${patientRecordKeyPrefix}${id}`
        const result = await chrome.storage.local.get(patientRecordKey);

        const patientRecord = result[patientRecordKey];

        if (patientRecord) {
            const data = patientRecord as PatientRecord;
            return data;
        }

        return null;
    },
    savePatientRecordInStorage: async (patientRecordId: string, patientRecord: PatientRecord): Promise<void> => {
        try {
            const storageKey = `${patientRecordKeyPrefix}${patientRecordId}`;
            await chrome.storage.local.set({ [storageKey]: patientRecord });
            console.log(`Extension: Patient record saved locally (${storageKey})`, patientRecord);
        } catch (error) {
            console.error(`Extension Error saving patient record:`, error);
        }
    }
};

export default PatientService;

