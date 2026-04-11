import fs from 'node:fs';
import path from 'node:path';

const base = path.join(process.cwd(), 'public', 'modules', 'jueces_paz');

const cleanText = (s) =>
  s
    .normalize('NFKD')
    // keep it broadly readable across Windows encodings
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const titleFromFile = (filename) =>
  cleanText(
    filename
      .replace(/\.html$/i, '')
      .replace(/_+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );

const listDirs = () =>
  fs
    .readdirSync(base, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort((a, b) => a.localeCompare(b, 'es'));

const listHtmlFiles = (dir) =>
  fs
    .readdirSync(path.join(base, dir), { withFileTypes: true })
    .filter((e) => e.isFile() && /\.html$/i.test(e.name))
    .map((e) => e.name)
    .sort((a, b) => a.localeCompare(b, 'es'));

const modules = [];
let moduleId = 1;

for (const dir of listDirs()) {
  const files = listHtmlFiles(dir);
  const lessonList = files.map((f, idx) => ({
    id: idx + 1,
    title: titleFromFile(f),
    duration: '5h',
    contentUrl: `/modules/jueces_paz/${encodeURIComponent(dir)}/${encodeURIComponent(f)}`,
  }));
  modules.push({
    id: moduleId++,
    title: cleanText(dir),
    duration: `${Math.max(1, lessonList.length) * 5}h`,
    lessons: lessonList.length,
    lessonList,
  });
}

process.stdout.write(JSON.stringify(modules, null, 2));

