"""Extract first-page HSL boarding tables using Poppler pdftotext."""
import csv
import re
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / 'data/raw/passengers'
OUT = ROOT / 'data/processed/passenger_boardings.csv'
REPORTS = [
    ('hsl_matkustajamaarat-0101_3112_2023_k.pdf', 'annual', [2023, 2022, 2019]),
    ('hsl_matkustajamaarat-0101_31122024.pdf', 'annual', [2024, 2023, 2019]),
    ('hsl_matkustajamaarat-0101_3112_2025.pdf', 'annual', [2025, 2024, 2019]),
    ('matkustajamaarat-1.1.-30.9.2026.pdf', 'jan-sep', [2026, 2025, 2019]),
]


def extract():
    records = {}
    for filename, period, years in REPORTS:
        text = subprocess.check_output(['pdftotext', '-f', '1', '-l', '1', '-layout', str(RAW / filename), '-'], encoding='utf-8')
        def values(label):
            line = next(line for line in text.splitlines() if re.match(r'^\s*' + re.escape(label) + r'\s{2,}', line))
            return [int(n.replace(',', '')) * 1000 for n in re.findall(r'(?<![\d-])\d+,\d{3}\b', line)]
        columns = {mode: values(label) for mode, label in [('Bus', 'Bussi yhteensä'), ('Metro', 'Metro'), ('Train', 'Lähijunat'), ('Ferry', 'Lautat'), ('Total', 'HSL-alue yhteensä')]}
        if years[0] <= 2024:
            tram = values('Raitiovaunu')[:3]
            tram[0] += values('Pikaraitiovaunu (linja 15)')[0]
            if years[0] == 2024:
                # The 2023 light rail figure is in the preceding report.
                tram[1] = records[('annual', 2023, 'Tram')]['boardings']
        else:
            tram = values('Raitioliikenne')[:2] if period == 'annual' else values('Raitioliikenne')[:3]
            if period == 'annual':
                tram.append(values('Kantakaupungin raitioliikenne')[2])
        columns['Tram'] = tram
        for i, year in enumerate(years):
            for mode, numbers in columns.items():
                key = (period, year, mode)
                row = dict(period=period, year=year, mode=mode, boardings=numbers[i], source=filename)
                if key in records:
                    assert records[key]['boardings'] == row['boardings'], key
                else:
                    records[key] = row
            total = sum(records[(period, year, m)]['boardings'] for m in ['Bus', 'Metro', 'Train', 'Ferry', 'Tram'])
            assert abs(total - records[(period, year, 'Total')]['boardings']) <= 3000, (period, year, total)
    return [records[k] for k in sorted(records)]


if __name__ == '__main__':
    rows = extract()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with OUT.open('w', newline='', encoding='utf-8') as file:
        writer = csv.DictWriter(file, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    print(f'Validated {len(rows)} records: {OUT}')
