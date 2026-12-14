"""Build fictional batch extracts for the short, public training edition."""
import json
import random
from pathlib import Path

root = Path(__file__).resolve().parents[2]
rng = random.Random(410)
ledger, bank = [], []
for year, gap in enumerate([820000, 1490000, 2650000, 3510000, 4370000], 2021):
    split = rng.randint(10, 65)*10000
    for quarter, delta in enumerate([split, 0, gap-split, 0], 1):
        ref = f"B{year-2000}{quarter}"
        value = rng.randrange(3000, 6500)*1000
        date = f"{year}-{quarter*3:02}-21"
        ledger.append(dict(ref=ref, posted=date, amount=value))
        bank.append(dict(ref=ref, confirmed=value-delta))

raw = []
for i, row in enumerate(ledger):
    year, month, day = row["posted"].split("-")
    raw.append(dict(ref=row["ref"] if i%3 else " "+row["ref"].lower()+" ",
                    posted=f"{day}/{month}/{year}" if i%2 else row["posted"],
                    amount=str(row["amount"]), note=None if i in (4,10,17) else "Q"+str(i%4+1)))
for index in (1,7,12,16):
    raw.append({**raw[index], "ref":ledger[index]["ref"].lower(), "posted":ledger[index]["posted"]})
rng.shuffle(raw)
rng.shuffle(bank)
output = root/"cases/case-001/public/review.json"
output.write_text(json.dumps(dict(raw=raw,ledger=ledger,bank=bank),indent=2)+"\n")
private = root/"private/case-001"
private.mkdir(parents=True,exist_ok=True)
(private/"sample-manifest.json").write_text(json.dumps({
    "repeated":[ledger[i]["ref"] for i in (1,7,12,16)],
    "optional_missing":[r["ref"] for r in raw if not r["note"]]}))
