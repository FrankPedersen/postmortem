# Udrulning: fremdrift under analysen

Samme zip-udrulning som i README (hele `api/`). Bagefter:

1. `POST https://kontraktbridge-postmortem.azurewebsites.net/api/fremdrift` med `{"job": "00000000000000000000000000000000"}` svarer 200 `{}`.
2. Med `{"job": "x"}` svarer den 400.
3. En analyse i appen viser "Regner spil … af …".

Appen virker også uden udrulningen; så viser bjælken kun, at der arbejdes.
