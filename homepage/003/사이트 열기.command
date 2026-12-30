#!/usr/bin/env bash
cd "$(dirname "$0")" && bin/start.sh && open "http://localhost:$(cat .run/server.port)/003/"
