/* PHP syntax check of the plugin with php-wasm (no local PHP needed). Run: node tests/phplint.mjs */
import { loadNodeRuntime } from '@php-wasm/node';
import { PHP } from '@php-wasm/universal';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'wordpress', 'power-bank-backup-calculator', 'power-bank-backup-calculator.php');
let bad = 0;
for (const ver of ['7.4', '8.3']) {
	const php = new PHP(await loadNodeRuntime(ver, { emscriptenOptions: { processId: 1 } }));
	php.writeFile('/tmp/p.php', fs.readFileSync(file, 'utf8'));
	const r = await php.run({ code: '<?php try { token_get_all(file_get_contents("/tmp/p.php"), TOKEN_PARSE); echo "OK"; } catch (ParseError $e) { echo "PARSE ERROR line ".$e->getLine().": ".$e->getMessage(); }' });
	console.log('PHP ' + ver + ': ' + r.text);
	if (r.text !== 'OK') bad++;
}
process.exit(bad ? 1 : 0);
