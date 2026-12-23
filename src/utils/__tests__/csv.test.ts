import { describe, it, expect, vi, afterEach } from 'vitest';
import { toCsv, downloadCsv, neutralizeFormula } from '../csv';

describe('neutralizeFormula', () => {
  it('prefixes cells starting with formula characters', () => {
    expect(neutralizeFormula('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(neutralizeFormula('+1+1')).toBe("'+1+1");
    expect(neutralizeFormula('-1+1')).toBe("'-1+1");
    expect(neutralizeFormula('@SUM(A1)')).toBe("'@SUM(A1)");
  });

  it('prefixes formula characters preceded by whitespace or ASCII control characters', () => {
    expect(neutralizeFormula('  =cmd')).toBe("'  =cmd");
    expect(neutralizeFormula('\t+cmd')).toBe("'\t+cmd");
    expect(neutralizeFormula('\u0000\u001f=1+1')).toBe("'\u0000\u001f=1+1");
  });

  it('leaves normal strings untouched', () => {
    expect(neutralizeFormula('hello world')).toBe('hello world');
    expect(neutralizeFormula('123.45')).toBe('123.45');
    expect(neutralizeFormula('')).toBe('');
  });
});

describe('toCsv', () => {
  it('quotes every cell and joins with commas', () => {
    expect(toCsv(['A', 'B'], [['1', '2']])).toBe('"A","B"\n"1","2"');
  });

  it('escapes embedded quotes by doubling them', () => {
    expect(toCsv(['H'], [['a "quoted" value']])).toBe('"H"\n"a ""quoted"" value"');
  });

  it('keeps commas and newlines inside a single quoted cell', () => {
    const csv = toCsv(['H'], [['a,b\nc']]);
    expect(csv).toBe('"H"\n"a,b\nc"');
  });

  it('renders null/undefined as empty quoted cells', () => {
    expect(toCsv(['A', 'B'], [[null, undefined]])).toBe('"A","B"\n"",""');
  });
});

describe('downloadCsv', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('creates a blob download with the given filename and revokes the url', () => {
    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    (URL as any).createObjectURL = createObjectURL;
    (URL as any).revokeObjectURL = revokeObjectURL;

    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    downloadCsv('out.csv', ['A'], [['1']]);

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
  });
});

describe('neutralizeFormula', () => {
  it('protects every formula marker after each ASCII control and whitespace prefix', () => {
    const prefixes = ['', ' ', ...Array.from({ length: 32 }, (_, i) => String.fromCharCode(i)),
      '\u00a0', '\u1680', '\u2003', '\u2028', '\u2029', '\u202f', '\u205f', '\u3000', '\ufeff', ' \t\u0000\u001f\u00a0'];
    for (const prefix of prefixes) for (const marker of '=+-@') {
      const input = `${prefix}${marker}SUM(A1)`;
      expect(neutralizeFormula(input)).toBe(`'${input}`);
    }
  });

  it('leaves empty, prefix-only and non-formula cells unchanged', () => {
    for (const input of ['', ' \t\u0000\u001f\ufeff', '0', 'Name', "'=SUM(A1)",
      'text=1', '\u007f=1', '\u0085=1', '\u200b=1', '\ud800=1', '😀=1']) {
      expect(neutralizeFormula(input)).toBe(input);
    }
  });

  it('quotes protected headers and cells without losing commas, newlines or embedded quotes', () => {
    expect(toCsv(['=Header'], [[' \t=SUM("A1",1)\nnext', null, undefined, -2]]))
      .toBe('"\'=Header"\n"\' \t=SUM(""A1"",1)\nnext","","","\'-2"');
  });
});
