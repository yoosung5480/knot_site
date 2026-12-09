
#!/bin/bash
set -euo pipefail

mkdir -p logs

for task in tasks/*.md; do
    name=$(basename "$task" .md)

    echo "RUNNING: $name"

    codex exec \
      --sandbox workspace-write \
      --json \
      --output-last-message "logs/$name.result.md" \
      - < "$task" \
      > "logs/$name.events.jsonl" \
      2> "logs/$name.stderr.log"

    echo "COMPLETED: $name"
done
