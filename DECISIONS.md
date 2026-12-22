# Decisions

Numbered, append-only. Never rewrite an entry; add a new one that supersedes it.

## D-001: Appointments found on the confirmation page are added only for known patients (2026-12-21)

When `Turn/TurnConfirmation/{id}` shows an appointment that isn't in `turnos` (no entry with that `turnoId` and no
matching `PENDIENTE`), the extension adds it only if the page's DNI matches the `nroDocumento` of a stored
`fichaPaciente{id}`. DNIs are compared as digits with leading zeros removed (the page shows `012345678`, the form `12345678`).
- Name matching was considered, but `PatientRecord` doesn't store the patient's name, so DNI is the only check for now.
- Fields the page doesn't show: `observaciones` is `''`, `fechaCreacionTurnoUTC` is the time the page was read.
  `email` and `celular` come from the page; `fichaPacienteId` is the matched record's id.
- This applies to both the "no se encuentra en el estado correcto" notice and the "turno confirmado" success page.

## D-002: The "no se encuentra en el estado correcto" notice is saved as CONFIRMADO (2026-12-21) — to review

DASPU shows the same notice for any appointment that can't be confirmed, so it may also be a cancelled one.
The page doesn't tell them apart; for now it is saved as `CONFIRMADO`. The maintainer will review this later.
- If a `PENDIENTE` appointment matches that page (service, provider, date and time), the page is ignored and nothing changes.
