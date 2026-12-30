#!/bin/bash
set -e
cd "$(dirname "$0")/../../launcher"
bin/start.sh
open "http://localhost:$(cat .run/server.port)/kim-junyoung/002/"
