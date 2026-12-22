import { afterEach, describe, expect, it, vi } from 'vitest';
import DOMScrapperService from './DOMScrapperService';
import { createChromeStorageFake } from '../test/chromeStorageFake';
import { AppointmentStates } from '../models/AppointmentStates';
import { parseLocalDateTimeToISO } from '../utils/dateFormatter';
import type Appointment from '../models/Appointment';
import type PatientRecord from '../models/PatientRecord';

const turnoId = 1234567;
const url = `https://turnos.daspu.com.ar/#!Turn/TurnConfirmation/${turnoId}`;
const alreadyConfirmedNotice = `El Turno Nro: ${turnoId} no se encuentra en el estado correcto para realizar la acción solicitada.`;
const confirmedNowNotice = 'Turno confirmado';

const storedPatient: PatientRecord = {
    nroDocumento: '12345678',
    tipoDocumento: 1,
    telefono: '3510000000',
    codArea: '351',
    celular: '3511111111',
    email: 'paciente@example.com',
};

// Markup copied from the real TurnConfirmation page, with fake patient data.
const renderConfirmationPage = (notice: string, dni = '012345678') => {
    document.body.innerHTML = `
        <div id="contentLoad">
        <form action="/Turn/TurnConfirmation/${turnoId}" id="TurnConfirmation" method="post">
            <input id="hdnTurnoId" name="TurnoId" type="hidden" value="${turnoId}">
            <div class="row"><div class="well col-md-24">${notice}</div></div>
            <div class="well form-inline">
                <div class="form-group">Fecha: <strong>
                    30/12/2026
                    10:45
                </strong>&nbsp;&nbsp;</div>
                <div class="form-group">Servicio: <strong>OTORRINOLARINGOLOGIA</strong>&nbsp;&nbsp;</div>
                <div class="form-group">Profesional: <strong>PEREZ JUAN</strong>&nbsp;&nbsp;</div>
                <div class="form-group">Ubicación: <strong>Sede Cofico</strong>&nbsp;&nbsp;</div>
                <div class="well row form-inline">
                    <div class="form-group">Paciente: <strong>
                        GOMEZ ANA .
                    </strong>&nbsp;&nbsp;</div>
                    <div class="form-group">DNI:
                        <strong>${dni}</strong>&nbsp;&nbsp;</div>
                    <div class="form-group">Edad: <strong>40</strong>&nbsp;&nbsp; Sexo: <strong>Femenino</strong>&nbsp;&nbsp;</div>
                    <div class="form-group">Te: <strong>3510000000</strong>&nbsp;&nbsp; Cel: <strong>3512222222</strong>&nbsp;&nbsp;</div>
                    <div class="form-group">E-mail: <strong>ana.gomez@example.com</strong>&nbsp;&nbsp;</div>
                    <div class="form-group">OS: <strong>DASPU</strong>&nbsp;&nbsp; Plan: <strong>FONDO SOLIDARIO C/IVA</strong>&nbsp;&nbsp;</div>
                </div>
            </div>
        </form>
        </div>`;
};

const pendingAppointmentShownOnPage: Appointment = {
    id: 'pending-1',
    fechaCreacionTurnoUTC: '2026-12-01T12:00:00.000Z',
    fechaUltimaModificacionUTC: '2026-12-01T12:00:00.000Z',
    fechaTurnoUTC: parseLocalDateTimeToISO('30/12/2026 10:45'),
    email: 'ana.gomez@example.com',
    servicio: 'OTORRINOLARINGOLOGIA',
    prestador: 'PEREZ JUAN',
    ubicacion: 'Sede Cofico',
    observaciones: '',
    estado: AppointmentStates.Pending,
};

const useStorage = (initialData: Record<string, unknown>) => {
    const storage = createChromeStorageFake(initialData);
    vi.stubGlobal('chrome', storage.chrome);
    return () => storage.getData().turnos as Appointment[];
};

afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
});

describe('DOMScrapperService.confirmAppointment on the "already confirmed" notice', () => {
    it('adds a CONFIRMADO appointment with the page data when the DNI matches a stored patient record', async () => {
        const getStoredAppointments = useStorage({ turnos: [], fichaPaciente987: storedPatient });
        renderConfirmationPage(alreadyConfirmedNotice);

        await DOMScrapperService.confirmAppointment(url);

        const [appointment] = getStoredAppointments();
        expect(getStoredAppointments()).toHaveLength(1);
        expect(appointment).toMatchObject({
            turnoId,
            estado: AppointmentStates.Confirmed,
            fichaPacienteId: 987,
            fechaTurnoUTC: parseLocalDateTimeToISO('30/12/2026 10:45'),
            servicio: 'OTORRINOLARINGOLOGIA',
            prestador: 'PEREZ JUAN',
            ubicacion: 'Sede Cofico',
            email: 'ana.gomez@example.com',
            celular: '3512222222',
            observaciones: '',
        });
        expect(appointment.id).toBeTruthy();
    });

    it('does nothing when the DNI matches no stored patient record', async () => {
        const getStoredAppointments = useStorage({ turnos: [], fichaPaciente987: storedPatient });
        renderConfirmationPage(alreadyConfirmedNotice, '099999999');

        await DOMScrapperService.confirmAppointment(url);

        expect(getStoredAppointments()).toEqual([]);
    });

    it('does nothing when an appointment with the same turnoId is already stored', async () => {
        const storedConfirmed = { ...pendingAppointmentShownOnPage, estado: AppointmentStates.Confirmed, turnoId };
        const getStoredAppointments = useStorage({ turnos: [storedConfirmed], fichaPaciente987: storedPatient });
        renderConfirmationPage(alreadyConfirmedNotice);

        await DOMScrapperService.confirmAppointment(url);

        expect(getStoredAppointments()).toEqual([storedConfirmed]);
    });

    it('leaves a matching PENDIENTE appointment untouched and adds nothing', async () => {
        const getStoredAppointments = useStorage({ turnos: [pendingAppointmentShownOnPage], fichaPaciente987: storedPatient });
        renderConfirmationPage(alreadyConfirmedNotice);

        await DOMScrapperService.confirmAppointment(url);

        expect(getStoredAppointments()).toEqual([pendingAppointmentShownOnPage]);
    });
});

describe('DOMScrapperService.confirmAppointment on the "turno confirmado" page', () => {
    it('confirms the matching PENDIENTE appointment and sets its turnoId', async () => {
        const getStoredAppointments = useStorage({ turnos: [pendingAppointmentShownOnPage], fichaPaciente987: storedPatient });
        renderConfirmationPage(confirmedNowNotice);

        await DOMScrapperService.confirmAppointment(url);

        expect(getStoredAppointments()).toHaveLength(1);
        expect(getStoredAppointments()[0]).toMatchObject({ id: 'pending-1', estado: AppointmentStates.Confirmed, turnoId });
    });

    it('adds a CONFIRMADO appointment when no PENDIENTE matches and the DNI matches a stored patient record', async () => {
        const getStoredAppointments = useStorage({ turnos: [], fichaPaciente987: storedPatient });
        renderConfirmationPage(confirmedNowNotice);

        await DOMScrapperService.confirmAppointment(url);

        expect(getStoredAppointments()).toHaveLength(1);
        expect(getStoredAppointments()[0]).toMatchObject({ turnoId, estado: AppointmentStates.Confirmed, fichaPacienteId: 987 });
    });
});
