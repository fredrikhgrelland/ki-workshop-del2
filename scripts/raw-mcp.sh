#!/usr/bin/env bash
# MCP uten klient: tre JSON-linjer inn på stdin, svarene ut på stdout. Det er hele protokollen.
#   npm run raw                 # internt spor
#   WORKSHOP_SPOR=eksternt npm run raw
cd "$(dirname "$0")/.."
if [ "${WORKSHOP_SPOR:-internt}" = "eksternt" ]; then
  KALL='{"name":"sok_artikler","arguments":{"sporring":"retrieval augmented generation","antall":2}}'
else
  KALL='{"name":"avdelingsoversikt","arguments":{"avdeling":"Salg"}}'
fi
{
  echo '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"terminal","version":"0"}}}'
  echo '{"jsonrpc":"2.0","method":"notifications/initialized"}'
  echo '{"jsonrpc":"2.0","id":2,"method":"tools/list"}'
  echo '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":'"$KALL"'}'
  sleep 3
} | WORKSHOP_KUNDE=terminal node src/transports/stdio.ts 2>/dev/null
