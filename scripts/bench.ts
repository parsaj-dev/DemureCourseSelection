import { readFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import type { Course, Meeting, Section } from '../src/domain/types.ts';

// The app uses extensionless relative imports, which Node's TypeScript loader does not resolve.
registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier.startsWith('.') && !specifier.endsWith('.ts')) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const { parseGenericCsv } = await import('../src/domain/import/genericCsv.ts');
const { minutesToTime } = await import('../src/domain/time.ts');
const { WEEKDAYS } = await import('../src/domain/types.ts');
const { generateSchedules } = await import('../src/scheduling/engine.ts');
const { defaultFilters } = await import('../src/scheduling/filters.ts');

function syntheticTerm(courseCount: number, sectionCount: number, seed: number): Course[] {
  const randomInt = (max: number) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return Math.floor((seed / 2 ** 32) * max);
  };

  function meeting(day: Meeting['day']): Meeting {
    const duration = 60 + 15 * randomInt(5);
    const start = 8 * 60 + 15 * randomInt((12 * 60 - duration) / 15 + 1);
    return {
      day,
      start: minutesToTime(start),
      end: minutesToTime(start + duration),
      delivery: randomInt(2) === 0 ? 'In-person' : 'Online',
    };
  }

  return Array.from({ length: courseCount }, (_, ci) => {
    const id = `C${ci + 1}`;
    const sections = Array.from({ length: sectionCount }, (_, si): Section => {
      const firstDay = randomInt(WEEKDAYS.length);
      const secondDay = (firstDay + 1 + randomInt(WEEKDAYS.length - 1)) % WEEKDAYS.length;
      return {
        id: `${id}S${si + 1}`,
        meetings: [meeting(WEEKDAYS[firstDay]), meeting(WEEKDAYS[secondDay])],
      };
    });
    return { id, code: id, name: `Course ${ci + 1}`, sections };
  });
}

function benchmark(label: string, courses: Course[], noPruning: boolean) {
  const selected = new Set(courses.map(({ id }) => id));
  const runs = Array.from({ length: 5 }, () => {
    const start = performance.now();
    const { stats } = generateSchedules(courses, selected, defaultFilters, { noPruning });
    return { stats, elapsed: performance.now() - start };
  });
  const { stats, elapsed } = runs.sort((a, b) => a.elapsed - b.elapsed)[2];

  console.log(
    `| ${label} | ${noPruning ? 'Off' : 'On'} | ${stats.combinations} | ${stats.nodes} | ${stats.pruned} | ${stats.evaluated} | ${stats.truncated ? 'Yes' : 'No'} | ${elapsed.toFixed(2)} |`,
  );
}

const sampleUrl = new URL('../samples/sait-software-development-term3.csv', import.meta.url);
const sample = parseGenericCsv(readFileSync(sampleUrl, 'utf8'));
if (sample.errors.length > 0) throw new Error(sample.errors.join('\n'));

const terms = [
  { label: 'SAIT Term 3 CSV', courses: sample.courses },
  ...[
    [6, 5, 605],
    [7, 6, 706],
    [8, 8, 808],
    [10, 10, 1010],
  ].map(([courses, sections, seed]) => ({
    label: `${courses}x${sections}`,
    courses: syntheticTerm(courses, sections, seed),
  })),
];

console.log(
  '| Size | Pruning | Combinations | Nodes visited | Pruned | Schedules scored | Truncated | Median ms (5 runs) |',
);
console.log('| --- | --- | ---: | ---: | ---: | ---: | --- | ---: |');
for (const { label, courses } of terms) {
  benchmark(label, courses, false);
  benchmark(label, courses, true);
}
