#!/bin/sh
set -eu
cd "$(dirname "$0")"
if [ ! -x .venv/bin/python ]; then
    python3 -m venv .venv
fi
if [ ! -f .venv/citebodh-1.ready ] || [ requirements.txt -nt .venv/citebodh-1.ready ]; then
    .venv/bin/python -m pip install --disable-pip-version-check -r requirements.txt
    touch .venv/citebodh-1.ready
fi
exec .venv/bin/python launch.py "$@"
