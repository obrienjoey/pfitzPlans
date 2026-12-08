import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import yaml from 'js-yaml';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const plansDir = path.join(__dirname, '../public/plans');
const manifestPath = path.join(plansDir, 'manifest.json');

try {
    const files = fs.readdirSync(plansDir);
    const plans = [];

    for (const file of files) {
        if ((file.endsWith('.yaml') || file.endsWith('.yml')) && file !== 'manifest.json') {
            const filePath = path.join(plansDir, file);
            const content = fs.readFileSync(filePath, 'utf8');
            // JSON_SCHEMA: only plain JSON-compatible data, no js-yaml custom types.
            const data = yaml.load(content, { schema: yaml.JSON_SCHEMA });
            
            if (data && data.id) {
                // Single source of truth: everything in the catalog entry comes
                // from the plan YAML itself — `weeks` is derived from the
                // schedule, the rest are authored fields copied verbatim.
                // (The old hand-written registry in src/config.ts drifted:
                // it claimed 14 weeks/fake titles for the 13-week FRR plans.)
                const entry = {
                    id: data.id,
                    name: data.name,
                    description: data.description || '',
                    type: data.type,
                    weeks: data.schedule ? data.schedule.length : 0,
                    path: `plans/${file}`
                };
                if (typeof data.shortName === 'string' && data.shortName) entry.shortName = data.shortName;
                if (typeof data.startingMi === 'number') entry.startingMi = data.startingMi;
                if (typeof data.peakMi === 'number') entry.peakMi = data.peakMi;
                plans.push(entry);
            }
        }
    }

    // Sort plans by ID to be deterministic
    plans.sort((a, b) => a.id.localeCompare(b.id));

    fs.writeFileSync(manifestPath, JSON.stringify(plans, null, 2), 'utf8');
    console.log(`Generated manifest with ${plans.length} plans at ${manifestPath}`);

    // Bundled fallback: the same generated catalog imported by the store so
    // first paint (and a failed manifest fetch) uses identical data — no
    // second hand-maintained registry. planFiles.test.ts asserts this file
    // stays in sync with the YAML/manifest if the script is not re-run.
    const fallbackPath = path.join(__dirname, '../src/data/plans.json');
    fs.writeFileSync(fallbackPath, JSON.stringify(plans, null, 2) + '\n', 'utf8');
    console.log(`Generated bundled fallback at ${fallbackPath}`);
} catch (err) {
    console.error('Error generating manifest:', err);
    process.exit(1);
}
