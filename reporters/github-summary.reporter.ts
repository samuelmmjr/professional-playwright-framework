import fs from 'node:fs';
import path from 'node:path';
import type {
  FullConfig,
  FullResult,
  Reporter,
  Suite,
  TestCase,
} from '@playwright/test/reporter';

/**
 * Publica o resultado no resumo da execução do GitHub Actions e destaca os
 * testes que só passaram em uma nova tentativa, que deixam o job verde.
 *
 * Fora do GitHub Actions, GITHUB_STEP_SUMMARY não existe e nada é escrito.
 */
export default class GithubSummaryReporter implements Reporter {
  private suite?: Suite;

  onBegin(_config: FullConfig, suite: Suite): void {
    this.suite = suite;
  }

  onEnd(result: FullResult): void {
    const summaryPath = process.env.GITHUB_STEP_SUMMARY;

    if (!summaryPath || !this.suite) {
      return;
    }

    fs.appendFileSync(
      summaryPath,
      buildSummary(this.suite.allTests(), result.status),
    );
  }

  printsToStdio(): boolean {
    return false;
  }
}

function buildSummary(tests: TestCase[], status: FullResult['status']): string {
  const withOutcome = (outcome: ReturnType<TestCase['outcome']>) =>
    tests.filter((test) => test.outcome() === outcome);

  const passed = withOutcome('expected');
  const flaky = withOutcome('flaky');
  const failed = withOutcome('unexpected');
  const skipped = withOutcome('skipped');

  const lines = [
    '## Resultado dos testes',
    '',
    '| Passaram de primeira | Só na nova tentativa | Falharam | Não rodaram |',
    '| ---: | ---: | ---: | ---: |',
    `| ${passed.length} | ${flaky.length} | ${failed.length} | ${skipped.length} |`,
    '',
  ];

  if (status === 'timedout' || status === 'interrupted') {
    lines.push(`A execução não terminou (\`${status}\`).`, '');
  }

  lines.push('### Testes que só passaram na nova tentativa', '');
  lines.push(...(flaky.length > 0 ? testTable(flaky) : ['Nenhum.']), '');

  if (failed.length > 0) {
    lines.push('### Testes que falharam', '', ...testTable(failed), '');
  }

  return `${lines.join('\n')}\n`;
}

function testTable(tests: TestCase[]): string[] {
  return [
    '| Teste | Projeto | Arquivo | Tentativas | Primeiro erro |',
    '| :--- | :--- | :--- | ---: | :--- |',
    ...tests.map((test) => {
      const file = path
        .relative(process.cwd(), test.location.file)
        .replaceAll('\\', '/');

      const cells = [
        escapeCell(test.title),
        escapeCell(test.parent.project()?.name ?? ''),
        escapeCell(`${file}:${test.location.line}`),
        String(test.results.length),
        escapeCell(firstError(test)),
      ];

      return `| ${cells.join(' | ')} |`;
    }),
  ];
}

function firstError(test: TestCase): string {
  const message =
    test.results.find((result) => result.error)?.error?.message ?? '';

  const firstLine = message
    .replace(/\u001b\[[0-9;]*m/g, '')
    .split('\n')[0]
    .trim();

  return firstLine.length > 200 ? `${firstLine.slice(0, 200)}...` : firstLine;
}

function escapeCell(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replace(/[\\`*_[\]|@]/g, (character) => `&#${character.charCodeAt(0)};`);
}
