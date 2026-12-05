# Methodology: Power Bank Backup Calculator 1.0.0 (5 December 2026)

## Question

How many full charges can this power bank realistically give my phone?

## Calculation

1. **Energy, not mAh.** A mAh figure only means something with its voltage. Both batteries are converted to watt-hours:
   `Wh = mAh × nominal cell voltage ÷ 1000` (IATA Lithium Battery Guidance Document: Wh = V × Ah). If the label prints Wh, the visitor can enter it directly.
2. **One efficiency factor, applied once.** `equivalent full charges = power bank Wh × end-to-end efficiency ÷ phone battery Wh`.
3. **A range, not a single number.** The low and high ends of the efficiency range give the low and high ends of the answer. Values are rounded to one decimal, and if both round the same the tool shows "about N".

## Assumptions and where they come from

All sources were opened and checked on 5 Dec 2026.

| Assumption | Default | Basis |
|---|---|---|
| Power bank cell voltage | 3.7 V (editable) | Lithium-ion nominal voltage is 3.6–3.7 V ([Battery University BU-205](https://batteryuniversity.com/article/bu-205-types-of-lithium-ion)); Xiaomi's 10000 mAh bank lists 37 Wh at 3.7 V ([Xiaomi spec page](https://www.mi.com/uk/product/xiaomi-22-5w-power-bank-10000/specs/)). |
| Phone cell voltage | 3.85 V (editable) | Phone batteries are listed at 3.85 V, and some at 3.8–3.82 V, in [Lenovo/Motorola's battery compliance table](https://www.lenovo.com/us/en/compliance/battery-msds/index.html) (e.g. BL270: 3.85 V, 15.4 Wh). We found no official source for 3.87 V, so it is not suggested. |
| End-to-end efficiency | 60–75% (editable) | **Power bank stage:** Xiaomi rates a 37 Wh bank at no less than 5500 mAh at 5 V (27.5 Wh), about 74%. Anker estimates 80–85% ([Anker support](https://service.anker.com/article-description/Why-is-the-Rated-Capacity-of-Power-Banks-Lower-Than-Expected)). China's [GB/T 35590-2017](https://codeofchina.com/standard/GBT35590-2017.html) requires at least 80% when the maker states no value. **Phone stage:** Anker estimates 80–90% (about 15% lost). **Combined:** 0.74–0.85 × 0.80–0.90 ≈ 0.59–0.77, so we use 60–75%. |
| Flight limits | ≤100 Wh / 100–160 Wh / >160 Wh | ICAO rules from 27 March 2026 ([UK CAA](https://www.caa.co.uk/commercial-industry/airlines/dangerous-goods/changes-to-rules-on-the-carriage-of-lithium-cellsbatteries-and-power-banks/)): up to 100 Wh needs no approval, 100–160 Wh needs the airline's approval, at most two power banks, no recharging on board. Spare batteries go in hand luggage only ([FAA PackSafe](https://www.faa.gov/hazmat/packsafe/lithium-batteries)). |
| Shop products | 3.7 V | Product mAh is read from the product name and assumed to be rated at 3.7 V. |

### Why the USB voltage is not used

USB carries power at 5 V, and USB Power Delivery adds 9, 15 and 20 V, plus 28–48 V in PD 3.1 ([USB-IF](https://www.usb.org/sites/default/files/2021-05/USB%20PG%20USB%20PD%203.1%20DevUpdate%20Announcement_FINAL.pdf)). That voltage describes delivery, not storage. "10,000 mAh at 5 V" would overstate the stored energy by about 35%. The conversion from the cell voltage up to USB voltage is one of the losses inside the efficiency range. The calculator refuses 5, 9, 12, 15, 20 and 28 V in the cell-voltage box.

## What we did not do

- **No lab measurements.** The tool does not claim measured results for any model.
- **No model-specific efficiency data.** We found no openly published, reliable per-model figures, so the range is generic and editable.
- **No default phone Wh beyond the example.** The phone list gives battery mAh from GSMArena and the makers' spec pages, checked 7 Nov 2026. The voltage stays the labelled 3.85 V assumption.

## Limitations

- "Equivalent full charges" = energy equal to 0 → 100% of the phone's battery. Real use (top-ups from 20–30%) gives more top-ups than full charges.
- Using the phone while charging, fast-charging heat, high room temperature and battery ageing all lower the result.
- Labels can be wrong or optimistic.
- Laptops and multi-cell packs: enter the Wh from their label.

## Example checks

- 40 Wh, 20 Wh, 70–80% gives 1.4–1.6.
- 20,000 mAh @ 3.7 V with 5,000 mAh @ 3.85 V at 60–75% gives 2.3–2.9.

Both are automated tests in `tests/core.test.js`.

## Changes

- 1.0.0 (5 Dec 2026): first release. It replaces the earlier Mobile Geeks calculator, which used a 60–80% range; its upper end was not supported by the sources above. The live page was corrected to 60–75% on 5 Dec 2026.
