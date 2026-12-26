import * as fs from 'fs';
import * as path from 'path';
import { parseSync } from 'oxc-parser';

export type CodeLayer = 'page' | 'component' | 'test' | 'util' | 'fixture' | 'data' | 'config';

export interface CodeChunk {
  id: string;
  filePath: string;
  layer: CodeLayer;
  symbolName: string;
  contextHeader: string;
  code: string;
  embeddingText: string;
}

const IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  '.github',
  '.vscode',
  'ai-impact',
  'auth',
  'playwright-report',
  'test-results',
  'allure-results',
  'allure-report',
  'dist',
  'build',
  'coverage',
]);

const IGNORED_JSON_FILES = new Set([
  'package.json',
  'package-lock.json',
  'tsconfig.json',
  'skills-lock.json',
]);

function inferLayer(relPath: string): CodeLayer {
  const lower = relPath.toLowerCase();
  if (lower.endsWith('.json')) return 'data';
  if (lower.includes('playwright.config')) return 'config';
  if (lower.endsWith('.spec.ts') || lower.endsWith('.test.ts') || lower.endsWith('.setup.ts') || lower.startsWith('tests/')) {
    return 'test';
  }
  if (lower.includes('fixture')) return 'fixture';
  if (lower.includes('component')) return 'component';
  if (lower.includes('page')) return 'page';
  return 'util';
}

function collectRepoFiles(dirPath: string, repoRoot: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const files: string[] = [];

  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dirPath, entry.name);

    if (entry.isDirectory()) {
      files.push(...collectRepoFiles(fullPath, repoRoot));
    } else if (entry.isFile()) {
      const isTs = entry.name.endsWith('.ts') && !entry.name.endsWith('.d.ts');
      const isDataJson =
        entry.name.endsWith('.json') &&
        !IGNORED_JSON_FILES.has(entry.name) &&
        !entry.name.startsWith('.');

      if (isTs || isDataJson) {
        files.push(fullPath);
      }
    }
  }
  return files;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function sliceNode(sourceText: string, node: any): string {
  return sourceText.slice(node.start, node.end).trim();
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getCalleeName(callee: any): string {
  if (!callee) return '';
  if (callee.type === 'Identifier') return callee.name;
  if (
    callee.type === 'MemberExpression' &&
    callee.object?.type === 'Identifier' &&
    callee.property?.type === 'Identifier'
  ) {
    return `${callee.object.name}.${callee.property.name}`;
  }
  return '';
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function getTestTitle(callExpr: any, sourceText: string): string | null {
  const calleeName = getCalleeName(callExpr.callee);
  const isTestCall =
    calleeName === 'test' ||
    calleeName === 'test.only' ||
    calleeName === 'test.skip' ||
    calleeName === 'test.fixme';

  if (!isTestCall || !callExpr.arguments || callExpr.arguments.length === 0) return null;

  const firstArg = callExpr.arguments[0];
  if (firstArg.type === 'Literal' && typeof firstArg.value === 'string') {
    return firstArg.value;
  }
  return sliceNode(sourceText, firstArg);
}

function chunkJsonFile(relPath: string, sourceText: string): CodeChunk[] {
  const chunks: CodeChunk[] = [];
  try {
    const parsed = JSON.parse(sourceText);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      for (const [key, value] of Object.entries(parsed)) {
        const code = JSON.stringify({ [key]: value }, null, 2);
        const contextHeader = `Layer: data | File: ${relPath} | DataKey: ${key}`;
        chunks.push({
          id: `${relPath}::${key}`,
          filePath: relPath,
          layer: 'data',
          symbolName: key,
          contextHeader,
          code,
          embeddingText: `${contextHeader}\n${code}`,
        });
      }
    }
  } catch {
    // Fallback if JSON is malformed or primitive
  }

  if (chunks.length === 0 && sourceText.trim().length > 0) {
    const symbolName = path.basename(relPath, '.json');
    const contextHeader = `Layer: data | File: ${relPath} | Dataset: ${symbolName}`;
    chunks.push({
      id: `${relPath}::${symbolName}`,
      filePath: relPath,
      layer: 'data',
      symbolName,
      contextHeader,
      code: sourceText.trim(),
      embeddingText: `${contextHeader}\n${sourceText.trim()}`,
    });
  }
  return chunks;
}

export function chunkRepository(repoRoot: string): CodeChunk[] {
  const chunks: CodeChunk[] = [];
  const files = collectRepoFiles(repoRoot, repoRoot);

  for (const absFile of files) {
    const relPath = path.relative(repoRoot, absFile).replace(/\\/g, '/');
    const sourceText = fs.readFileSync(absFile, 'utf-8');
    if (!sourceText.trim()) continue;

    const layer = inferLayer(relPath);

    if (layer === 'data') {
      chunks.push(...chunkJsonFile(relPath, sourceText));
      continue;
    }

    const parsed = parseSync(relPath, sourceText);
    const body = parsed.program.body;

    const imports = body
      .filter((stmt) => stmt.type === 'ImportDeclaration')
      .map((stmt) => sliceNode(sourceText, stmt));
    const importSummary = imports.join(' | ');
    const fileChunksStart = chunks.length;

    for (const stmt of body) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const decl: any =
        stmt.type === 'ExportNamedDeclaration' && stmt.declaration
          ? stmt.declaration
          : stmt;

      // 1. Class Methods (skipping constructor locator boilerplate)
      if (decl.type === 'ClassDeclaration' && decl.id) {
        const className = decl.id.name;
        const superClass = decl.superClass ? ` extends ${sliceNode(sourceText, decl.superClass)}` : '';
        const classHeader = `${className}${superClass}`;

        for (const member of decl.body.body) {
          if (
            member.type === 'MethodDefinition' &&
            member.key?.type === 'Identifier' &&
            member.key.name !== 'constructor'
          ) {
            const methodName = member.key.name;
            const symbolName = `${className}.${methodName}`;
            const code = sliceNode(sourceText, member);
            const contextHeader = `Layer: ${layer} | File: ${relPath} | Class: ${classHeader} | Imports: ${importSummary}`;

            chunks.push({
              id: `${relPath}::${symbolName}`,
              filePath: relPath,
              layer,
              symbolName,
              contextHeader,
              code,
              embeddingText: `${contextHeader}\n${code}`,
            });
          }
        }
      }

      // 2. Top-level functions
      if (decl.type === 'FunctionDeclaration' && decl.id) {
        const symbolName = decl.id.name;
        const code = sliceNode(sourceText, decl);
        const contextHeader = `Layer: ${layer} | File: ${relPath} | Function: ${symbolName} | Imports: ${importSummary}`;

        chunks.push({
          id: `${relPath}::${symbolName}`,
          filePath: relPath,
          layer,
          symbolName,
          contextHeader,
          code,
          embeddingText: `${contextHeader}\n${code}`,
        });
      }

      // 3. Playwright test('...', ...) blocks (top-level or inside test.describe)
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const extractTests = (node: any) => {
        if (node.type !== 'ExpressionStatement' || node.expression?.type !== 'CallExpression') return;
        const call = node.expression;
        const calleeName = getCalleeName(call.callee);

        if (calleeName === 'test.describe' && call.arguments?.length >= 2) {
          const callback = call.arguments[1];
          if (
            (callback.type === 'ArrowFunctionExpression' || callback.type === 'FunctionExpression') &&
            callback.body?.type === 'BlockStatement'
          ) {
            callback.body.body.forEach(extractTests);
          }
          return;
        }

        const testTitle = getTestTitle(call, sourceText);
        if (testTitle) {
          const symbolName = `test: ${testTitle}`;
          const code = sliceNode(sourceText, node);
          const contextHeader = `Layer: ${layer} | File: ${relPath} | Test: ${testTitle} | Imports: ${importSummary}`;

          chunks.push({
            id: `${relPath}::${symbolName}`,
            filePath: relPath,
            layer,
            symbolName,
            contextHeader,
            code,
            embeddingText: `${contextHeader}\n${code}`,
          });
        }
      };

      extractTests(stmt);
    }

    // 4. Fallback for declarative files like fixtures and playwright.config.ts
    if (chunks.length === fileChunksStart) {
      const symbolName = path.basename(relPath, '.ts');
      const contextHeader = `Layer: ${layer} | File: ${relPath} | Module: ${symbolName}`;
      chunks.push({
        id: `${relPath}::${symbolName}`,
        filePath: relPath,
        layer,
        symbolName,
        contextHeader,
        code: sourceText.trim(),
        embeddingText: `${contextHeader}\n${sourceText.trim()}`,
      });
    }
  }

  return chunks;
}