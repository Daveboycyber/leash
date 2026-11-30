# traces

Put real run logs here for judges.

Generate one:

```bash
node src/cli.js --goal "Summarize https://example.com in three bullets" | tee traces/example-run.txt
node src/cli.js --freeze
node src/cli.js --goal "Should not run" | tee traces/blocked-run.txt
node src/cli.js --unfreeze
```
